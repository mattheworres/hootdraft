import type { ViewedDraft } from '../../domain/draft';
import type { UserId } from '../../domain/ids';
import { draft, lockedDraft } from './draft-fixtures';
import {
  DEFAULT_TABLE_STATE,
  filterDrafts,
  hasFilters,
  nextSort,
  pageCount,
  pageNumbers,
  parseTableState,
  sortDrafts,
  toRowView,
} from './draft-list';
import type { TableState } from './draft-list';

const names = (drafts: ViewedDraft[]) => drafts.map((viewed) => viewed.name);
const userId = (value: number) => value as UserId;
const withState = (overrides: Partial<TableState>): TableState => ({
  ...DEFAULT_TABLE_STATE,
  ...overrides,
});

describe('filterDrafts', () => {
  const alpha = draft({ id: 1, name: 'Alpha Owls', commissioner: { id: userId(7), name: 'Zed' } });
  const beta = draft({
    id: 2,
    name: 'Beta',
    league: 'MLB',
    status: 'Complete',
    commissioner: { id: userId(8), name: 'Owls Fan' },
  });
  const secret = lockedDraft(3, 'Secret Owls');
  const all = [alpha, beta, secret];

  it('keeps each Draft when no filter is set', () => {
    expect(filterDrafts(all, DEFAULT_TABLE_STATE)).toEqual(all);
  });

  it('searches the Draft name only, ignoring case (W-25)', () => {
    expect(names(filterDrafts(all, withState({ name: 'oWLs' })))).toEqual([
      'Alpha Owls',
      'Secret Owls',
    ]);
    expect(filterDrafts(all, withState({ name: 'Zed' }))).toEqual([]);
  });

  it('keeps the Drafts of one League, and none that a Draft Password hides', () => {
    expect(names(filterDrafts(all, withState({ league: 'MLB' })))).toEqual(['Beta']);
  });

  it('keeps the Drafts with one status, and none that a Draft Password hides', () => {
    expect(names(filterDrafts(all, withState({ status: 'Setting Up' })))).toEqual(['Alpha Owls']);
  });

  it('keeps the Drafts of one Commissioner, by ID', () => {
    const commissioner = { id: userId(8), name: 'Owls Fan' };

    expect(names(filterDrafts(all, withState({ commissioner })))).toEqual(['Beta']);
  });

  it('keeps the Drafts that match every filter', () => {
    expect(filterDrafts(all, withState({ name: 'beta', league: 'NFL' }))).toEqual([]);
  });
});

describe('sortDrafts', () => {
  const old = draft({
    id: 1,
    name: 'bravo',
    league: 'NHL',
    status: 'Complete',
    createTime: new Date('2026-01-01T00:00:00Z'),
    commissioner: { id: userId(1), name: 'Cy' },
  });
  const middle = draft({
    id: 2,
    name: 'Alpha',
    league: 'MLB',
    status: 'In Progress',
    createTime: new Date('2026-02-01T00:00:00Z'),
    commissioner: { id: userId(2), name: 'Ann' },
  });
  const newest = draft({
    id: 3,
    name: 'Charlie',
    league: 'NFL',
    status: 'Setting Up',
    createTime: new Date('2026-03-01T00:00:00Z'),
    commissioner: { id: userId(3), name: 'Bo' },
  });
  const drafts = [old, newest, middle];

  it('puts the newest Draft first when no header is chosen (W-25)', () => {
    expect(names(sortDrafts(drafts, null))).toEqual(['Charlie', 'Alpha', 'bravo']);
  });

  it.each([
    ['name', ['Alpha', 'bravo', 'Charlie']],
    ['league', ['Alpha', 'Charlie', 'bravo']],
    ['commissioner', ['Alpha', 'Charlie', 'bravo']],
    ['created', ['bravo', 'Alpha', 'Charlie']],
    ['status', ['Charlie', 'Alpha', 'bravo']],
  ] as const)('sorts by %s ascending, then descending', (column, ascending) => {
    expect(names(sortDrafts(drafts, { column, descending: false }))).toEqual(ascending);
    expect(names(sortDrafts(drafts, { column, descending: true }))).toEqual(
      [...ascending].reverse(),
    );
  });

  it('puts a Draft that a Draft Password hides before the others by League and Created, and after them by status', () => {
    const hidden = lockedDraft(9, 'Hidden');

    expect(sortDrafts([old, hidden], { column: 'league', descending: false })[0]).toBe(hidden);
    expect(sortDrafts([old, hidden], { column: 'created', descending: false })[0]).toBe(hidden);
    expect(sortDrafts([old, hidden], { column: 'status', descending: false })[1]).toBe(hidden);
  });

  it('keeps the order of the API for Drafts that tie', () => {
    const first = draft({ id: 4, name: 'Same' });
    const second = draft({ id: 5, name: 'same' });

    expect(sortDrafts([second, first], { column: 'name', descending: false })).toEqual([
      second,
      first,
    ]);
  });

  it('does not change the array that it gets', () => {
    sortDrafts(drafts, { column: 'name', descending: false });

    expect(names(drafts)).toEqual(['bravo', 'Charlie', 'Alpha']);
  });
});

describe('nextSort', () => {
  it('goes ascending, descending, then to no sort', () => {
    const ascending = nextSort(null, 'league');
    const descending = nextSort(ascending, 'league');

    expect(ascending).toEqual({ column: 'league', descending: false });
    expect(descending).toEqual({ column: 'league', descending: true });
    expect(nextSort(descending, 'league')).toBeNull();
  });

  it('starts another header ascending', () => {
    expect(nextSort({ column: 'name', descending: true }, 'status')).toEqual({
      column: 'status',
      descending: false,
    });
  });
});

describe('hasFilters', () => {
  it.each([
    [{ name: 'a' }, true],
    [{ league: 'NFL' }, true],
    [{ status: 'Complete' }, true],
    [{ commissioner: { id: userId(1), name: 'Ann' } }, true],
    [{ sort: { column: 'name', descending: false } }, false],
    [{ page: 3 }, false],
    [{}, false],
  ] as const)('%j gives %s', (overrides, expected) => {
    expect(hasFilters(withState(overrides as Partial<TableState>))).toBe(expected);
  });
});

describe('pageCount', () => {
  it.each([
    [0, 1],
    [15, 1],
    [16, 2],
    [45, 3],
  ])('%i Drafts give %i pages', (total, pages) => {
    expect(pageCount(total)).toBe(pages);
  });
});

describe('pageNumbers', () => {
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, index) => from + index);

  it('lists each page of a short table', () => {
    expect(pageNumbers(1, 2)).toEqual([1, 2]);
  });

  it('shows 7 pages around the current page', () => {
    expect(pageNumbers(1, 20)).toEqual(range(1, 7));
    expect(pageNumbers(10, 20)).toEqual(range(7, 13));
  });

  it('stays inside the last pages', () => {
    expect(pageNumbers(20, 20)).toEqual(range(14, 20));
  });
});

describe('parseTableState', () => {
  it('reads what the table saved', () => {
    const saved = withState({
      name: 'owls',
      league: 'MLB',
      status: 'Complete',
      commissioner: { id: userId(4), name: 'Bo' },
      sort: { column: 'created', descending: true },
      page: 2,
    });

    expect(parseTableState(JSON.stringify(saved))).toEqual(saved);
  });

  it.each([
    null,
    '',
    'not json',
    '[]',
    '{"page":"two"}',
    '{"sort":{"column":"nope"}}',
    '{"league":"XFL"}',
  ])('starts a new table for %j', (saved) => {
    expect(parseTableState(saved)).toEqual(DEFAULT_TABLE_STATE);
  });
});

describe('toRowView', () => {
  it('shows a Draft with its League, create time, and the text of its status', () => {
    const viewed = draft({
      id: 4,
      name: 'Owls',
      league: 'MLB',
      status: 'Complete',
      statusText: 'Completed',
      hasDraftPassword: true,
      createTime: new Date('2026-03-01T00:00:00Z'),
    });

    expect(toRowView(viewed)).toEqual({
      id: 4,
      name: 'Owls',
      padlocked: true,
      league: 'MLB',
      commissionerName: 'Ann',
      created: new Date('2026-03-01T00:00:00Z'),
      statusLabel: 'complete',
      statusText: 'Completed',
    });
  });

  it.each([
    ['Setting Up', 'undrafted'],
    ['In Progress', 'in_progress'],
  ] as const)('names the %s label %s', (status, label) => {
    expect(toRowView(draft({ id: 1, status })).statusLabel).toBe(label);
  });

  it('shows a Draft that a Draft Password hides with a padlock and no League, create time, or status', () => {
    expect(toRowView(lockedDraft(5, 'Secret'))).toEqual({
      id: 5,
      name: 'Secret',
      padlocked: true,
      league: '',
      commissionerName: 'Ann',
      created: null,
      statusLabel: 'locked',
      statusText: 'Locked',
    });
  });
});
