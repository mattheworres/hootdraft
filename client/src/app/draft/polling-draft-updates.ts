import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { catchError, EMPTY, exhaustMap, map, of, takeWhile, timer } from 'rxjs';
import { HootDraftApi } from '../api/hootdraft-api';
import type { ViewedDraft } from '../domain/draft';
import type { DraftId } from '../domain/ids';
import type { DraftUpdate } from './draft-updates';
import { DraftUpdates } from './draft-updates';

export const POLL_INTERVAL_MS = 2750;

/** Only an In Progress Draft changes, and a Draft Password hides it. A Setting Up Draft is not polled (W-11). */
const needsUpdates = (draft: ViewedDraft): boolean =>
  !draft.locked && draft.status === 'In Progress';

@Injectable()
export class PollingDraftUpdates extends DraftUpdates {
  private readonly api = inject(HootDraftApi);

  follow(draft: ViewedDraft): Observable<DraftUpdate> {
    if (!needsUpdates(draft)) {
      return EMPTY;
    }

    return timer(POLL_INTERVAL_MS, POLL_INTERVAL_MS).pipe(
      exhaustMap(() => this.poll(draft.id)),
      // The update that ends the Draft's changes (Complete, a reset to Setting Up, a lock) is the last one
      takeWhile((update) => !update.ok || needsUpdates(update.draft), true),
    );
  }

  private poll(draftId: DraftId): Observable<DraftUpdate> {
    return this.api.draft(draftId).pipe(
      map((draft): DraftUpdate => ({ ok: true, draft })),
      catchError(() => of<DraftUpdate>({ ok: false })),
    );
  }
}
