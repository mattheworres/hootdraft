import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { attempt } from '../../api/attempt';
import { HootDraftApi } from '../../api/hootdraft-api';
import type { DraftFilterOptions, DraftStatus, League, ViewedDraft } from '../../domain/draft';
import type { Commissioner } from '../../domain/user';
import { ToastStore } from '../../shared/toast/toast.store';
import type { Filters, SortColumn, TableState } from './draft-list';
import {
  DEFAULT_TABLE_STATE,
  filterDrafts,
  hasFilters,
  nextSort,
  PAGE_SIZE,
  pageCount,
  pageNumbers,
  parseTableState,
  sortDrafts,
} from './draft-list';

// sessionStorage is per tab, so the table keeps its state for the life of the tab, as in the AngularJS client
const STORAGE_KEY = 'hootdraft.draftTable';
const MOST_SUGGESTIONS = 10;

const { name, league, status, commissioner } = DEFAULT_TABLE_STATE;
const NO_FILTERS: Filters = { name, league, status, commissioner };

const NO_OPTIONS: DraftFilterOptions = { leagues: [], statuses: [] };

export const HomeStore = signalStore(
  withState(() => {
    const { page, ...choices } = parseTableState(sessionStorage.getItem(STORAGE_KEY));

    return {
      drafts: [] as ViewedDraft[],
      loading: true,
      options: NO_OPTIONS,
      /** The page that the viewer chose. `page` is this one, kept inside the table. */
      chosenPage: page,
      ...choices,
    };
  }),
  withComputed((store) => {
    const filters = computed<Filters>(() => ({
      name: store.name(),
      league: store.league(),
      status: store.status(),
      commissioner: store.commissioner(),
    }));
    const matches = computed(() =>
      sortDrafts(filterDrafts(store.drafts(), filters()), store.sort()),
    );
    const total = computed(() => pageCount(matches().length));
    // The Drafts arrive after the table opens. Until then, the page of an earlier visit stays.
    const page = computed(() =>
      store.loading() ? store.chosenPage() : Math.min(store.chosenPage(), total()),
    );

    return {
      pageCount: total,
      page,
      rows: computed(() => matches().slice((page() - 1) * PAGE_SIZE, page() * PAGE_SIZE)),
      pageNumbers: computed(() => pageNumbers(page(), total())),
      /** The pager follows the list of the API, not the filters, as before */
      pagerShown: computed(() => store.drafts().length > PAGE_SIZE),
      filters,
      filtersActive: computed(() => hasFilters(filters())),
    };
  }),
  withMethods((store) => {
    const save = (): void => {
      const state: TableState = {
        ...store.filters(),
        sort: store.sort(),
        page: store.chosenPage(),
      };

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    };

    return {
      /** A change of the filters or of the sort starts again on page 1. */
      _change: (changes: Partial<Omit<TableState, 'page'>>): void => {
        patchState(store, { ...changes, chosenPage: 1 });
        save();
      },

      _choosePage: (page: number): void => {
        patchState(store, { chosenPage: page });
        save();
      },
    };
  }),
  withMethods((store, api = inject(HootDraftApi), toasts = inject(ToastStore)) => {
    const loadDrafts = async (): Promise<void> => {
      const result = await attempt(api.drafts());

      if (result.ok) {
        patchState(store, { drafts: result.value });
      } else {
        toasts.error('Unable to load drafts');
      }

      patchState(store, { loading: false });
    };

    const loadOptions = async (): Promise<void> => {
      const result = await attempt(api.draftFilterOptions());

      if (result.ok) {
        patchState(store, { options: result.value });
      } else {
        toasts.error('Cannot load draft options', 'Error');
      }
    };

    return {
      load: async (): Promise<void> => {
        await Promise.all([loadDrafts(), loadOptions()]);
      },

      search: (name: string): void => store._change({ name }),
      chooseLeague: (league: League | null): void => store._change({ league }),
      chooseStatus: (status: DraftStatus | null): void => store._change({ status }),
      chooseCommissioner: (commissioner: Commissioner | null): void =>
        store._change({ commissioner }),
      sortBy: (column: SortColumn): void => store._change({ sort: nextSort(store.sort(), column) }),

      resetFilters: (): void => store._change(NO_FILTERS),

      goToPage: (page: number): void => {
        if (page < 1 || page > store.pageCount()) {
          return;
        }

        store._choosePage(page);
      },

      /** The Commissioners that match the text, at most 10. A failed search gives a toast and no suggestions. */
      findCommissioners: async (searchTerm: string): Promise<Commissioner[]> => {
        const result = await attempt(api.searchCommissioners(searchTerm));

        if (result.ok) {
          return result.value.slice(0, MOST_SUGGESTIONS);
        }

        toasts.clear();
        toasts.error('Unable to search commissioners');

        return [];
      },
    };
  }),
);
