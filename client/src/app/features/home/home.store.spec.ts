import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HootDraftApi } from '../../api/hootdraft-api';
import type { DraftFilterOptions, ViewedDraft } from '../../domain/draft';
import type { UserId } from '../../domain/ids';
import type { Commissioner } from '../../domain/user';
import { ToastStore } from '../../shared/toast/toast.store';
import { draft } from './draft-fixtures';
import { HomeStore } from './home.store';

const OPTIONS: DraftFilterOptions = {
  leagues: ['NFL', 'MLB'],
  statuses: [{ status: 'Setting Up', text: 'Setting Up' }],
};
const refused = () => throwError(() => new HttpErrorResponse({ status: 500 }));
const ann: Commissioner = { id: 1 as UserId, name: 'Ann' };

/** Drafts that were created a day apart: the number 1 is the oldest. */
const numberedDrafts = (count: number): ViewedDraft[] =>
  Array.from({ length: count }, (_, index) =>
    draft({
      id: index + 1,
      name: `D${String(index + 1).padStart(2, '0')}`,
      createTime: new Date(Date.UTC(2026, 0, index + 1)),
    }),
  );

function setUp(api: Partial<Record<keyof HootDraftApi, unknown>> = {}) {
  TestBed.configureTestingModule({
    providers: [
      HomeStore,
      {
        provide: HootDraftApi,
        useValue: {
          drafts: () => of([]),
          draftFilterOptions: () => of(OPTIONS),
          searchCommissioners: () => of([]),
          ...api,
        },
      },
    ],
  });

  return { store: TestBed.inject(HomeStore), toasts: TestBed.inject(ToastStore) };
}

async function setUpWith(drafts: ViewedDraft[]) {
  const home = setUp({ drafts: () => of(drafts) });
  await home.store.load();

  return home;
}

const rowNames = (store: InstanceType<typeof HomeStore>) => store.rows().map((row) => row.name);

afterEach(() => sessionStorage.clear());

describe('HomeStore loading', () => {
  it('shows the loading indicator until the Draft list arrives (W-24)', async () => {
    const { store } = setUp({ drafts: () => of(numberedDrafts(2)) });

    expect(store.loading()).toBe(true);
    await store.load();

    expect(store.loading()).toBe(false);
    expect(store.rows()).toHaveLength(2);
  });

  it('gives a toast and an empty table when the Draft list fails', async () => {
    const { store, toasts } = setUp({ drafts: refused });

    await store.load();

    expect(store.loading()).toBe(false);
    expect(store.rows()).toEqual([]);
    expect(toasts.toasts().map(({ message }) => message)).toEqual(['Unable to load drafts']);
  });

  it('gives a toast and filters without entries when the options fail', async () => {
    const { store, toasts } = setUp({ draftFilterOptions: refused });

    await store.load();

    expect(store.options()).toEqual({ leagues: [], statuses: [] });
    expect(toasts.toasts()[0]).toMatchObject({
      message: 'Cannot load draft options',
      title: 'Error',
    });
  });

  it('keeps the options', async () => {
    const { store } = await setUpWith([]);

    expect(store.options()).toEqual(OPTIONS);
  });
});

describe('HomeStore table', () => {
  it('shows the newest Draft first, 15 to a page', async () => {
    const { store } = await setUpWith(numberedDrafts(16));

    expect(rowNames(store)).toHaveLength(15);
    expect(rowNames(store)[0]).toBe('D16');
    expect(store.pageCount()).toBe(2);

    store.goToPage(2);

    expect(rowNames(store)).toEqual(['D01']);
  });

  it('ignores a page that does not exist', async () => {
    const { store } = await setUpWith(numberedDrafts(16));

    store.goToPage(3);
    store.goToPage(0);

    expect(store.page()).toBe(1);
  });

  it('shows the pager when the list of the API has more than 15 Drafts, also after a filter', async () => {
    const { store } = await setUpWith(numberedDrafts(16));

    store.search('D01');

    expect(rowNames(store)).toEqual(['D01']);
    expect(store.pagerShown()).toBe(true);
  });

  it('shows no pager for 15 Drafts', async () => {
    const { store } = await setUpWith(numberedDrafts(15));

    expect(store.pagerShown()).toBe(false);
  });

  it('goes back to page 1 when a filter or the sort changes', async () => {
    const { store } = await setUpWith(numberedDrafts(40));

    store.goToPage(3);
    store.search('D');
    expect(store.page()).toBe(1);

    store.goToPage(3);
    store.chooseLeague('NFL');
    expect(store.page()).toBe(1);

    store.goToPage(3);
    store.chooseStatus('Setting Up');
    expect(store.page()).toBe(1);

    store.goToPage(3);
    store.chooseCommissioner(ann);
    expect(store.page()).toBe(1);

    store.goToPage(3);
    store.sortBy('name');
    expect(store.page()).toBe(1);
  });

  it('shows the last page when the saved page is past the end', async () => {
    sessionStorage.setItem(
      'hootdraft.draftTable',
      JSON.stringify({
        name: '',
        league: null,
        status: null,
        commissioner: null,
        sort: null,
        page: 9,
      }),
    );
    const { store } = await setUpWith(numberedDrafts(16));

    expect(store.page()).toBe(2);
  });

  it('sorts a header ascending, then descending, then not at all', async () => {
    const { store } = await setUpWith(numberedDrafts(3));

    store.sortBy('name');
    expect(rowNames(store)).toEqual(['D01', 'D02', 'D03']);
    store.sortBy('name');
    expect(rowNames(store)).toEqual(['D03', 'D02', 'D01']);
    store.sortBy('name');
    expect(rowNames(store)).toEqual(['D03', 'D02', 'D01']);
    expect(store.sort()).toBeNull();
  });

  it('filters, and chooses "remove" with null', async () => {
    const drafts = [
      draft({ id: 1, name: 'Football', league: 'NFL' }),
      draft({ id: 2, name: 'Baseball', league: 'MLB', status: 'Complete' }),
    ];
    const { store } = await setUpWith(drafts);

    store.chooseLeague('MLB');
    expect(rowNames(store)).toEqual(['Baseball']);
    store.chooseLeague(null);
    store.chooseStatus('Setting Up');
    expect(rowNames(store)).toEqual(['Football']);
    store.chooseStatus(null);
    store.chooseCommissioner(ann);
    expect(rowNames(store)).toEqual(['Football', 'Baseball']);
    store.chooseCommissioner(null);

    expect(store.filtersActive()).toBe(false);
  });

  it('resets each filter and the search box, and keeps the sort (W-25)', async () => {
    const { store } = await setUpWith(numberedDrafts(3));
    store.sortBy('name');
    store.search('none');
    store.chooseLeague('MLB');
    store.chooseStatus('Complete');
    store.chooseCommissioner(ann);

    expect(store.rows()).toEqual([]);
    expect(store.filtersActive()).toBe(true);

    store.resetFilters();

    expect(store.name()).toBe('');
    expect(store.filtersActive()).toBe(false);
    expect(rowNames(store)).toEqual(['D01', 'D02', 'D03']);
  });
});

describe('HomeStore saved state', () => {
  it('gives a new store of the same tab the same filters, sort, and page', async () => {
    const first = await setUpWith(numberedDrafts(40));
    first.store.chooseLeague('NFL');
    first.store.sortBy('name');
    first.store.goToPage(2);
    first.store.chooseCommissioner(ann);
    TestBed.resetTestingModule();

    const { store } = setUp({ drafts: () => of(numberedDrafts(40)) });

    expect(store.league()).toBe('NFL');
    expect(store.sort()).toEqual({ column: 'name', descending: false });
    expect(store.commissioner()).toEqual(ann);
    expect(store.page()).toBe(1);
  });

  it('keeps the page after the Drafts load (W-38)', async () => {
    const first = await setUpWith(numberedDrafts(40));
    first.store.goToPage(2);
    TestBed.resetTestingModule();

    const { store } = setUp({ drafts: () => of(numberedDrafts(40)) });
    expect(store.page()).toBe(2);
    await store.load();

    expect(store.page()).toBe(2);
    expect(rowNames(store)[0]).toBe('D25');
  });
});

describe('HomeStore commissioner search', () => {
  const people = Array.from({ length: 12 }, (_, index) => ({
    id: (index + 1) as UserId,
    name: `Cm${index + 1}`,
  }));

  it('gives at most 10 suggestions', async () => {
    const { store } = setUp({ searchCommissioners: () => of(people) });

    expect(await store.findCommissioners('cm')).toEqual(people.slice(0, 10));
  });

  it('gives a toast and no suggestions when the search fails, and closes the other toasts', async () => {
    const { store, toasts } = setUp({ searchCommissioners: refused });
    toasts.info('Older toast');

    expect(await store.findCommissioners('cm')).toEqual([]);

    expect(toasts.toasts().map(({ message }) => message)).toEqual([
      'Unable to search commissioners',
    ]);
  });
});
