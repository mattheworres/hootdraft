import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import type { Observable } from 'rxjs';
import { catchError, EMPTY, merge, pipe, switchMap, tap, throwError } from 'rxjs';
import { HootDraftApi } from '../../api/hootdraft-api';
import type { Draft, DraftStatus } from '../../domain/draft';
import type { DraftId } from '../../domain/ids';
import type { Manager, Pick } from '../../domain/pick';
import { DraftStore } from '../../draft/draft.store';
import { ToastStore } from '../../shared/toast/toast.store';

/** "Last 5 Picks" and the next five of "Upcoming Picks" */
const PICKS_SHOWN = 5;

/** What the screen's data depends on. A reset changes the status and leaves the counter (W-39). */
interface DraftKey {
  id: DraftId;
  status: DraftStatus;
  counter: number;
  /** An editor gets the Commissioner list of the Managers */
  editable: boolean;
}

interface RoundKey {
  id: DraftId;
  counter: number;
  round: number;
}

/** Null is data that did not arrive yet */
interface DraftData {
  managers: Manager[] | null;
  lastPicks: Pick[] | null;
  lastPicksFailed: boolean;
  nextPicks: Pick[] | null;
  nextPicksFailed: boolean;
}

interface RoundData {
  roundPicks: Pick[] | null;
  roundPicksFailed: boolean;
}

const NO_DRAFT_DATA: DraftData = {
  managers: null,
  lastPicks: null,
  lastPicksFailed: false,
  nextPicks: null,
  nextPicksFailed: false,
};
const NO_ROUND_DATA: RoundData = { roundPicks: null, roundPicksFailed: false };

const sameKey = <Key extends object>(a: Key | null, b: Key | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    (Object.keys(a) as (keyof Key)[]).every((field) => a[field] === b[field]));

const isSameDraftAndStatus = (a: DraftKey, b: DraftKey): boolean =>
  a.id === b.id && a.status === b.status;

/**
 * Stores the answer of a request. A request that fails stores its failure and ends, so that the next key loads again.
 * Another error is a defect in the client, so it goes on.
 */
function settle<Value>(
  request: Observable<Value>,
  store: (value: Value) => void,
  fail: () => void,
): Observable<unknown> {
  return request.pipe(
    tap(store),
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      fail();

      return EMPTY;
    }),
  );
}

/**
 * The data of the Draft index besides the Draft itself, which stays in the DraftStore with its updates. A change of
 * the Draft's key loads it again, and an answer for an earlier key is dropped.
 */
export const DraftIndexStore = signalStore(
  withState({ ...NO_DRAFT_DATA, ...NO_ROUND_DATA, round: 1 }),
  withMethods((store, api = inject(HootDraftApi), toasts = inject(ToastStore)) => ({
    _fetchManagers: ({ id, editable }: DraftKey) =>
      settle(
        editable ? api.commissionerManagers(id) : api.managers(id),
        (managers) => patchState(store, { managers }),
        () => toasts.error('Unable to load managers'),
      ),

    _fetchLastAndNextPicks: ({ id }: DraftKey) =>
      merge(
        settle(
          api.lastSelectedPicks(id, PICKS_SHOWN),
          (lastPicks) => patchState(store, { lastPicks, lastPicksFailed: false }),
          () => patchState(store, { lastPicksFailed: true }),
        ),
        settle(
          api.nextPicks(id, PICKS_SHOWN),
          (nextPicks) => patchState(store, { nextPicks, nextPicksFailed: false }),
          () => patchState(store, { nextPicksFailed: true }),
        ),
      ),
  })),
  withMethods((store, api = inject(HootDraftApi), toasts = inject(ToastStore)) => {
    let lastKey: DraftKey | null = null;

    /** Data of another Draft or status, or for another kind of viewer, must not show while the new data loads */
    const clearOutdated = (key: DraftKey) => {
      if (!lastKey || !isSameDraftAndStatus(lastKey, key)) {
        patchState(store, { ...NO_DRAFT_DATA, ...NO_ROUND_DATA, round: 1 });
      } else if (lastKey.editable !== key.editable) {
        patchState(store, NO_DRAFT_DATA);
      }

      lastKey = key;
    };

    /** The Round Picks of a Complete Draft have their own key, so they are not among these */
    const fetchDraftData = (key: DraftKey | null): Observable<unknown> => {
      if (key?.status === 'Setting Up') {
        return store._fetchManagers(key);
      }

      return key?.status === 'In Progress' ? store._fetchLastAndNextPicks(key) : EMPTY;
    };

    return {
      chooseRound: (round: number): void => patchState(store, { ...NO_ROUND_DATA, round }),

      _loadDraftData: rxMethod<DraftKey | null>(
        pipe(
          tap((key) => {
            if (key) {
              clearOutdated(key);
            }
          }),
          switchMap(fetchDraftData),
        ),
      ),

      _loadRound: rxMethod<RoundKey | null>(
        switchMap((key) =>
          key === null
            ? EMPTY
            : settle(
                api.roundPicks(key.id, key.round, { selectedOnly: true, ascending: true }),
                (roundPicks) => patchState(store, { roundPicks, roundPicksFailed: false }),
                () => {
                  toasts.error('Unable to load picks');
                  patchState(store, { roundPicksFailed: true });
                },
              ),
        ),
      ),
    };
  }),
  withHooks({
    onInit(store, draftStore = inject(DraftStore)) {
      const loaded = (): Draft | null =>
        draftStore.status() === 'loaded' ? draftStore.draft() : null;

      // Called before _loadRound, so that the Round of a new Draft is 1 before its Picks are asked for
      store._loadDraftData(
        computed(
          () => {
            const draft = loaded();

            return (
              draft && {
                id: draft.id,
                status: draft.status,
                counter: draft.counter,
                editable: draft.editableByViewer,
              }
            );
          },
          { equal: sameKey },
        ),
      );
      store._loadRound(
        computed(
          () => {
            const draft = loaded();

            return draft?.status === 'Complete'
              ? { id: draft.id, counter: draft.counter, round: store.round() }
              : null;
          },
          { equal: sameKey },
        ),
      );
    },
  }),
);
