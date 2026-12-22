import type { Observable } from 'rxjs';
import type { ViewedDraft } from '../domain/draft';

/** The Draft as it is now, or the news that asking for it failed. The stream goes on after a failure. */
export type DraftUpdate = { ok: true; draft: ViewedDraft } | { ok: false };

/**
 * Where the draft store gets the changes of a Draft (docs/adr/0004-angular-client-architecture.md). The store
 * unsubscribes when it is done with the Draft. The source ends the stream when the Draft needs no more updates. The
 * store must not rely on the source being polling (polling-draft-updates.ts), the app's choice (app.config.ts).
 */
export abstract class DraftUpdates {
  abstract follow(draft: ViewedDraft): Observable<DraftUpdate>;
}
