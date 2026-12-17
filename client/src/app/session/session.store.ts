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
import { firstValueFrom, timeout } from 'rxjs';
import { apiErrorMessage, isUnauthorized } from '../api/api-errors';
import { HootDraftApi } from '../api/hootdraft-api';
import type { Credentials, EmailedKey, Invitation, NewAccount, SessionUser } from '../domain/user';
import { screenData } from '../shared/current-url';
import { ToastStore } from '../shared/toast/toast.store';

// sessionStorage is per tab, as in the AngularJS client: a reload keeps the user, and a new tab asks /me
const STORAGE_KEY = 'hootdraft.sessionUser';
const SESSION_CHECK_TIMEOUT_MS = 10_000;

export type LoginResult = { loggedIn: true } | { loggedIn: false; message: string };

export type RegisterResult = { registered: true } | { registered: false; message: string };

export type VerifyEmailResult =
  { emailVerified: true; user: SessionUser } | { emailVerified: false; message: string };

/** A null message: the session ended, and the shared message says so (NAV-06 in docs/flow-inventory.md). */
export type InviteResult = { invited: true } | { invited: false; message: string | null };

/** The text for a request that the API refused. Another error is a defect in the client, so it goes on. */
function refusal(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    throw error;
  }

  return apiErrorMessage(error);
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

        if (screenData(router).requiresLogin) {
          void router.navigateByUrl('/login');
        }
      },
    };
  }),
  withMethods(
    (store, api = inject(HootDraftApi), router = inject(Router), toasts = inject(ToastStore)) => ({
      /**
       * Asks the API whom the session cookie belongs to. The client calls it once, on start.
       *
       * The guards of /home and the login routes wait for this answer, and the browser never gives up on a request.
       * So a /me that hangs would leave those routes blank. After 10 seconds the check stops waiting, and the tab keeps
       * what it knew: the user of a reloaded tab, or nobody. A session that did end then gets a 401 at the next request.
       */
      checkSession(): Promise<void> {
        store._checked.promise = firstValueFrom(
          api.me().pipe(timeout(SESSION_CHECK_TIMEOUT_MS)),
        ).then(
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
          return { loggedIn: false, message: refusal(error) };
        }
      },

      async invite(invitation: Invitation): Promise<InviteResult> {
        try {
          await firstValueFrom(api.invite(invitation));

          return { invited: true };
        } catch (error) {
          return { invited: false, message: isUnauthorized(error) ? null : refusal(error) };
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
  withMethods((store, api = inject(HootDraftApi)) => ({
    async register(account: NewAccount): Promise<RegisterResult> {
      try {
        await firstValueFrom(api.register(account));

        return { registered: true };
      } catch (error) {
        return { registered: false, message: refusal(error) };
      }
    },

    /** The API starts the login session. The client shows it only when the screen calls startSession. */
    async verifyEmail(link: EmailedKey): Promise<VerifyEmailResult> {
      try {
        return {
          emailVerified: true,
          user: await firstValueFrom(api.submitEmailVerificationKey(link)),
        };
      } catch (error) {
        return { emailVerified: false, message: refusal(error) };
      }
    },

    startSession(user: SessionUser): void {
      store._setUser(user);
    },
  })),
);
