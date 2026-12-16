import { Injectable, signal } from '@angular/core';

/** The header that carries the Draft Password. The API reads its name from DRAFT_PASSWORD_HEADER in .env. */
export const DRAFT_PASSWORD_HEADER = 'X-PhpDraft-DraftPassword';

const STORAGE_KEY = 'hootdraft.draftPassword';

/** The Draft Password that the viewer entered last. It lasts as long as the tab, as in the AngularJS client. */
@Injectable({ providedIn: 'root' })
export class DraftPasswordStorage {
  private readonly stored = signal(sessionStorage.getItem(STORAGE_KEY));

  readonly password = this.stored.asReadonly();

  set(password: string): void {
    sessionStorage.setItem(STORAGE_KEY, password);
    this.stored.set(password);
  }

  clear(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.stored.set(null);
  }
}
