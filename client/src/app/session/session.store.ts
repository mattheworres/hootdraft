import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage, isUnauthorized } from '../api/api-errors';
import { HootDraftApi } from '../api/hootdraft-api';
import type { Credentials, SessionUser } from '../domain/user';
import { ToastStore } from '../shared/toast/toast.store';

// sessionStorage is per tab, as in the AngularJS client: a reload keeps the user, and a new tab asks /me
const STORAGE_KEY = 'hootdraft.sessionUser';

export type LoginResult = { loggedIn: true } | { loggedIn: false; message: string };

/** Whether the screen that shows needs a login. A route says so in its data (`requiresLogin`, set in app.routes.ts). */
function screenRequiresLogin(router: Router): boolean {
  let route = router.routerState.snapshot.root;

  while (route.firstChild) {
    route = route.firstChild;
  }

  return route.data['requiresLogin'] === true;
}

function storedUser(): SessionUser | null {
  const stored = sessionStorage.getItem(STORAGE_KEY);

  return stored === null ? null : (JSON.parse(stored) as SessionUser);
}

/**
 * The login session: the user that the session cookie belongs to, or null. The cookie is HttpOnly, so the client
 * only knows what the API last said. The user lasts in the tab's sessionStorage, so a reload shows it at once.
 */
export const SessionStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({ user: storedUser() })),
  withProps(() => ({ _checked: { promise: Promise.resolve() } })),
  withComputed(({ user }) => ({
    loggedIn: computed(() => user() !== null),
  })),
  withMethods((store, router = inject(Router), toasts = inject(ToastStore)) => {
    const setUser = (user: SessionUser | null): void => {
      if (user === null) {
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      }

      patchState(store, { user });
    };

    return {
      _setUser: setUser,

      /**
       * The API answered 401 to a request that needs a login: the session ended on the server. A public screen stays
       * (W-48 in docs/flow-inventory.md). A screen that needs a login goes to /login. On the start, no screen shows
       * yet, and the guard of the route does that.
       */
      sessionEnded(): void {
        if (!store.loggedIn()) {
          return;
        }

        setUser(null);
        toasts.info('Your login has expired. You must log back in if you wish to continue.');

        if (screenRequiresLogin(router)) {
          void router.navigateByUrl('/login');
        }
      },
    };
  }),
  withMethods(
    (store, api = inject(HootDraftApi), router = inject(Router), toasts = inject(ToastStore)) => ({
      /** Asks the API whom the session cookie belongs to. The client calls it once, on start. */
      checkSession(): Promise<void> {
        store._checked.promise = firstValueFrom(api.me()).then(
          (user) => store._setUser(user),
          (error: unknown) => {
            if (isUnauthorized(error)) {
              store.sessionEnded();
            }
          },
        );

        return store._checked.promise;
      },

      /** Resolves when the check on start has an answer, logged in or not. It never rejects. */
      sessionChecked(): Promise<void> {
        return store._checked.promise;
      },

      async logIn(credentials: Credentials): Promise<LoginResult> {
        store._setUser(null);

        try {
          store._setUser(await firstValueFrom(api.logIn(credentials)));

          return { loggedIn: true };
        } catch (error) {
          if (!(error instanceof HttpErrorResponse)) {
            throw error;
          }

          return { loggedIn: false, message: apiErrorMessage(error) };
        }
      },

      /** Ends the session on the server. The tab is logged out at once, whatever the API answers. */
      logOut(): void {
        firstValueFrom(api.logOut()).catch(() => undefined);
        store._setUser(null);
        toasts.info('Logged Out');
        void router.navigateByUrl('/home');
      },
    }),
  ),
);
