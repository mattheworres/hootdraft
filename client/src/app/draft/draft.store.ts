import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import type { Subscription } from 'rxjs';
import { filter } from 'rxjs';
import { HootDraftApi } from '../api/hootdraft-api';
import type { Draft, LeagueData, LockedDraft, ViewedDraft } from '../domain/draft';
import type { DraftId } from '../domain/ids';
import { draftIdFrom } from '../domain/ids';
import { ToastStore } from '../shared/toast/toast.store';
import type { DraftUpdate } from './draft-updates';
import { DraftUpdates } from './draft-updates';

export type DraftLoadStatus =
  'idle' | 'loading' | 'loaded' | 'not-found' | 'locked' | 'error' | 'connection-problem';

const NOT_FOUND: number = HttpStatusCode.NotFound;

export const DRAFT_ERROR_MESSAGE =
  'We seem to be having trouble loading this draft, possibly due to network connectivity issues';

/** After this many failed polls in a row, the viewer has a connection problem (DRAFT-12). */
export const MOST_FAILED_POLLS = 5;

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;

const sameValue = (a: unknown, b: unknown): boolean => {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }

  return isObject(a) && isObject(b) ? isSameFields(a, b) : a === b;
};

function isSameFields(a: object, b: object): boolean {
  const keys = Object.keys(a);

  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) =>
      sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    )
  );
}

const statusOf = (viewed: ViewedDraft): DraftLoadStatus => (viewed.locked ? 'locked' : 'loaded');

/** The Draft ID of the route that shows, as `:draft_id`, or null on a route without a Draft. */
function routeDraftId(router: Router): DraftId | null {
  let route = router.routerState.snapshot.root;
  let id: string | null = route.paramMap.get('draft_id');

  while (route.firstChild) {
    route = route.firstChild;
    id = route.paramMap.get('draft_id') ?? id;
  }

  return id === null ? null : draftIdFrom(id);
}

interface DraftState {
  status: DraftLoadStatus;
  draftId: DraftId | null;
  viewed: ViewedDraft | null;
  leagueData: LeagueData | null;
}

const NOTHING_LOADED: DraftState = {
  status: 'idle',
  draftId: null,
  viewed: null,
  leagueData: null,
};

/**
 * The Draft of the route, for every screen of the Draft routes. It loads the Draft when the route has a `:draft_id`
 * and drops it, and its updates, when the viewer leaves the Draft routes (DRAFT-13). The app creates the store on
 * start (app.config.ts), so that it sees each route.
 */
export const DraftStore = signalStore(
  { providedIn: 'root' },
  withState(NOTHING_LOADED),
  withProps(() => ({
    _loadRequest: null as Subscription | null,
    _updatesRequest: null as Subscription | null,
    _failedPolls: 0,
  })),
  withComputed((store) => ({
    /** The Draft, unless it is locked or not loaded */
    draft: computed<Draft | null>(() => {
      const viewed = store.viewed();

      return viewed && !viewed.locked ? viewed : null;
    }),
    lockedDraft: computed<LockedDraft | null>(() => {
      const viewed = store.viewed();

      return viewed?.locked ? viewed : null;
    }),
    /** The Commissioner of the Draft, which a locked Draft shows too. 07a uses it for the redirect of W-02. */
    commissioner: computed(() => store.viewed()?.commissioner ?? null),
  })),
  withMethods((store, toasts = inject(ToastStore), updatesSource = inject(DraftUpdates)) => {
    const warn = () => {
      toasts.clear();
      toasts.warning(DRAFT_ERROR_MESSAGE);
    };

    const stopUpdates = () => {
      store._updatesRequest?.unsubscribe();
      store._updatesRequest = null;
    };

    const onUpdate = (update: DraftUpdate) => {
      if (!update.ok) {
        store._failedPolls += 1;
        warn();

        if (store._failedPolls >= MOST_FAILED_POLLS) {
          stopUpdates();
          patchState(store, { status: 'connection-problem' });
        }

        return;
      }

      store._failedPolls = 0;
      const current = store.viewed();

      // A new object on each poll would wake every screen, so a Draft that did not change stays
      if (!current || !isSameFields(current, update.draft)) {
        patchState(store, {
          viewed: update.draft,
          status: statusOf(update.draft),
        });
      }
    };

    return {
      _warn: warn,
      _stopUpdates: stopUpdates,
      _follow: (draft: ViewedDraft): void => {
        stopUpdates();
        store._failedPolls = 0;
        store._updatesRequest = updatesSource.follow(draft).subscribe(onUpdate);
      },
    };
  }),
  withMethods((store, api = inject(HootDraftApi)) => {
    const stopLoading = () => {
      store._loadRequest?.unsubscribe();
      store._loadRequest = null;
    };

    const fail = (draftId: DraftId, error: unknown) => {
      store._warn();

      if (!(error instanceof HttpErrorResponse)) {
        patchState(store, { draftId, status: 'error' });
        throw error;
      }

      patchState(store, { draftId, status: error.status === NOT_FOUND ? 'not-found' : 'error' });
    };

    const load = (draftId: DraftId) => {
      stopLoading();
      store._stopUpdates();
      patchState(store, { ...NOTHING_LOADED, draftId, status: 'loading' });
      store._loadRequest = api.draftWithLeagueData(draftId).subscribe({
        next: ({ draft, leagueData }) => {
          patchState(store, {
            viewed: draft,
            leagueData,
            status: statusOf(draft),
          });
          store._follow(draft);
        },
        error: (error: unknown) => fail(draftId, error),
      });
    };

    return {
      /** Shows the Draft of this ID. The Draft that shows already stays. */
      open: (draftId: DraftId): void => {
        // A Draft that failed to load gets another try on each screen, as in the AngularJS client
        if (store.draftId() !== draftId || ['error', 'not-found'].includes(store.status())) {
          load(draftId);
        }
      },

      /** Loads the Draft again, for example after the viewer entered the Draft Password. */
      reload: (): void => {
        const draftId = store.draftId();

        if (draftId !== null) {
          load(draftId);
        }
      },

      close: (): void => {
        stopLoading();
        store._stopUpdates();
        patchState(store, NOTHING_LOADED);
      },
    };
  }),
  withHooks({
    onInit(store, router = inject(Router), destroyRef = inject(DestroyRef)) {
      router.events
        .pipe(
          filter((event) => event instanceof NavigationEnd),
          takeUntilDestroyed(destroyRef),
        )
        .subscribe(() => {
          const draftId = routeDraftId(router);

          if (draftId === null) {
            store.close();
          } else {
            store.open(draftId);
          }
        });
    },
    onDestroy(store) {
      store.close();
    },
  }),
);
