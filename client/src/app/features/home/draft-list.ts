import type { Draft, DraftStatus, League, ViewedDraft } from '../../domain/draft';
import { DRAFT_STATUSES, LEAGUES } from '../../domain/draft';
import type { DraftId } from '../../domain/ids';
import type { Commissioner } from '../../domain/user';

export const PAGE_SIZE = 15;
export const DISPLAYED_PAGES = 7;

export type SortColumn = 'name' | 'league' | 'commissioner' | 'created' | 'status';
const SORT_COLUMNS: SortColumn[] = ['name', 'league', 'commissioner', 'created', 'status'];

export interface Sort {
  column: SortColumn;
  descending: boolean;
}

/** The order of the table while no header is chosen: the newest Draft first */
export const DEFAULT_SORT: Sort = { column: 'created', descending: true };

export interface TableState {
  name: string;
  league: League | null;
  status: DraftStatus | null;
  commissioner: Commissioner | null;
  /** Null: DEFAULT_SORT */
  sort: Sort | null;
  page: number;
}

export type Filters = Pick<TableState, 'name' | 'league' | 'status' | 'commissioner'>;

export const DEFAULT_TABLE_STATE: TableState = {
  name: '',
  league: null,
  status: null,
  commissioner: null,
  sort: null,
  page: 1,
};

/** The CSS name of a Draft status in styles/drafts.less. It is the status as the API stores it. */
export const statusLabelName = (status: DraftStatus): string =>
  ({ 'Setting Up': 'undrafted', 'In Progress': 'in_progress', Complete: 'complete' })[status];

/** What one row of the table shows. A Draft that a Draft Password hides shows no League, create time or status. */
export interface DraftRowView {
  id: DraftId;
  name: string;
  padlocked: boolean;
  league: string;
  commissionerName: string;
  created: Date | null;
  statusLabel: string;
  statusText: string;
}

export function toRowView(viewed: ViewedDraft): DraftRowView {
  const row = {
    id: viewed.id,
    name: viewed.name,
    commissionerName: viewed.commissioner.name,
  };

  if (viewed.locked) {
    return {
      ...row,
      padlocked: true,
      league: '',
      created: null,
      statusLabel: 'locked',
      statusText: 'Locked',
    };
  }

  return {
    ...row,
    padlocked: viewed.hasDraftPassword,
    league: viewed.league,
    created: viewed.createTime,
    statusLabel: statusLabelName(viewed.status),
    statusText: viewed.statusText,
  };
}

export const hasFilters = ({ name, league, status, commissioner }: Filters): boolean =>
  name !== '' || league !== null || status !== null || commissioner !== null;

/** A Draft that a Draft Password hides has no League, status or create time. */
const unlocked = (viewed: ViewedDraft): Draft | null => (viewed.locked ? null : viewed);

const matchesLeague = (viewed: ViewedDraft, league: League | null) =>
  league === null || unlocked(viewed)?.league === league;

const matchesStatus = (viewed: ViewedDraft, status: DraftStatus | null) =>
  status === null || unlocked(viewed)?.status === status;

const matchesCommissioner = (viewed: ViewedDraft, commissioner: Commissioner | null) =>
  commissioner === null || viewed.commissioner.id === commissioner.id;

export function filterDrafts(drafts: ViewedDraft[], filters: Filters): ViewedDraft[] {
  const name = filters.name.toLowerCase();

  return drafts.filter(
    (viewed) =>
      viewed.name.toLowerCase().includes(name) &&
      matchesLeague(viewed, filters.league) &&
      matchesStatus(viewed, filters.status) &&
      matchesCommissioner(viewed, filters.commissioner),
  );
}

type SortKey = string | number;

const SORT_KEYS: Record<SortColumn, (viewed: ViewedDraft) => SortKey> = {
  name: (viewed) => viewed.name.toLowerCase(),
  league: (viewed) => unlocked(viewed)?.league.toLowerCase() ?? '',
  commissioner: (viewed) => viewed.commissioner.name.toLowerCase(),
  created: (viewed) => unlocked(viewed)?.createTime.getTime() ?? 0,
  // A hidden Draft has no status: it goes after the Complete ones
  status: (viewed) => {
    const draft = unlocked(viewed);

    return draft === null ? DRAFT_STATUSES.length : DRAFT_STATUSES.indexOf(draft.status);
  },
};

function compare(a: SortKey, b: SortKey): number {
  if (a === b) {
    return 0;
  }

  return a < b ? -1 : 1;
}

/** Sorts a copy. Drafts that tie keep their order. */
export function sortDrafts(drafts: ViewedDraft[], sort: Sort | null): ViewedDraft[] {
  const { column, descending } = sort ?? DEFAULT_SORT;
  const key = SORT_KEYS[column];
  const direction = descending ? -1 : 1;

  return [...drafts].sort((a, b) => direction * compare(key(a), key(b)));
}

export function nextSort(current: Sort | null, column: SortColumn): Sort | null {
  if (current?.column !== column) {
    return { column, descending: false };
  }

  return current.descending ? null : { column, descending: true };
}

export const pageCount = (total: number): number => Math.max(1, Math.ceil(total / PAGE_SIZE));

export function pageNumbers(current: number, total: number): number[] {
  const first = Math.max(1, current - Math.floor(DISPLAYED_PAGES / 2));
  const end = Math.min(total + 1, first + DISPLAYED_PAGES);
  const start = Math.max(1, end - DISPLAYED_PAGES);

  return Array.from({ length: end - start }, (_, index) => start + index);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isOneOf = (choices: readonly unknown[]) => (value: unknown) => choices.includes(value);
const orNull = (isValid: (value: unknown) => boolean) => (value: unknown) =>
  value === null || isValid(value);

const isCommissioner = (value: unknown) =>
  isRecord(value) && typeof value['id'] === 'number' && typeof value['name'] === 'string';

const isSort = (value: unknown) =>
  isRecord(value) &&
  isOneOf(SORT_COLUMNS)(value['column']) &&
  typeof value['descending'] === 'boolean';

const SAVED_FIELD_CHECKS: Record<keyof TableState, (value: unknown) => boolean> = {
  name: (value) => typeof value === 'string',
  league: orNull(isOneOf(LEAGUES)),
  status: orNull(isOneOf(DRAFT_STATUSES)),
  commissioner: orNull(isCommissioner),
  sort: orNull(isSort),
  page: (value) => Number.isInteger(value) && Number(value) >= 1,
};

/** The table state that was saved as JSON. Anything else than a whole state gives a new table. */
export function parseTableState(saved: string | null): TableState {
  let parsed: unknown;

  try {
    parsed = JSON.parse(saved ?? '');
  } catch {
    return DEFAULT_TABLE_STATE;
  }

  const isWhole =
    isRecord(parsed) &&
    Object.entries(SAVED_FIELD_CHECKS).every(([field, isValid]) => isValid(parsed[field]));

  return isWhole ? (parsed as TableState) : DEFAULT_TABLE_STATE;
}
