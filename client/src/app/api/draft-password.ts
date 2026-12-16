import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';

/** The header that carries the Draft Password. The API expects this name (`Draft::PASSWORD_HEADER`). */
export const DRAFT_PASSWORD_HEADER = 'X-PhpDraft-DraftPassword';

const STORAGE_KEY = 'hootdraft.draftPassword';

/** The Draft Password that the viewer entered last. It lasts as long as the tab, as in the AngularJS client. */
export const DraftPasswordStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({ password: sessionStorage.getItem(STORAGE_KEY) })),
  withMethods((store) => ({
    set(password: string): void {
      sessionStorage.setItem(STORAGE_KEY, password);
      patchState(store, { password });
    },

    clear(): void {
      sessionStorage.removeItem(STORAGE_KEY);
      patchState(store, { password: null });
    },
  })),
);
