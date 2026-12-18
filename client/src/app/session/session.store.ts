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
import { isUnauthorized } from '../api/api-errors';
import type { Attempt } from '../api/attempt';
import { attempt } from '../api/attempt';
import { HootDraftApi } from '../api/hootdraft-api';
import type {
  Credentials,
  EmailedKey,
  Invitation,
  NewAccount,
  ProfileChange,
  ProfileUpdate,
  SessionUser,
  UserProfile,
} from '../domain/user';
import { screenData } from '../shared/current-url';
import { ToastStore } from '../shared/toast/toast.store';

// sessionStorage is per tab, as in the AngularJS client: a reload keeps the user, and a new tab asks /me
const STORAGE_KEY = 'hootdraft.sessionUser';
const SESSION_CHECK_TIMEOUT_MS = 10_000;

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

      async logIn(credentials: Credentials): Promise<Attempt<SessionUser>> {
        store._setUser(null);
        const result = await attempt(api.logIn(credentials));

        if (result.ok) {
          store._setUser(result.value);
        }

        return result;
      },

      /** A session that ended is told by the shared message, and the user is logged out by then. */
      invite(invitation: Invitation): Promise<Attempt> {
        return attempt(api.invite(invitation));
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
    register(account: NewAccount): Promise<Attempt> {
      return attempt(api.register(account));
    },

    /** The API starts the login session. The client shows it only when the screen calls startSession. */
    submitEmailVerificationKey(link: EmailedKey): Promise<Attempt<SessionUser>> {
      return attempt(api.submitEmailVerificationKey(link));
    },

    requestPasswordReset(request: { email: string; recaptcha: string }): Promise<Attempt> {
      return attempt(api.requestPasswordReset(request));
    },

    checkResetKey(link: EmailedKey): Promise<Attempt> {
      return attempt(api.checkResetKey(link));
    },

    /** Sets the password with a Reset Key from a Reset or an Invitation. The API logs the user in, and so does the client. */
    async setPassword(link: EmailedKey, password: string): Promise<Attempt<SessionUser>> {
      const result = await attempt(api.setPassword(link, password));

      if (result.ok) {
        store._setUser(result.value);
      }

      return result;
    },

    loadProfile(): Promise<Attempt<UserProfile>> {
      return attempt(api.profile());
    },

    /**
     * Saves the profile. A new password or email ends the login session on the server, so the tab logs out too.
     * Otherwise the navigation shows the saved name.
     */
    async updateProfile(change: ProfileChange): Promise<Attempt<ProfileUpdate>> {
      const result = await attempt(api.updateProfile(change));

      if (!result.ok) {
        return result;
      }

      const { endsLoginSession, emailSent } = result.value;

      if (endsLoginSession) {
        store._setUser(null);

        return { ok: true, value: emailSent ? 'emailChanged' : 'passwordChanged' };
      }

      const user = store.user();

      if (user !== null && user.name !== change.name) {
        store._setUser({ ...user, name: change.name });
      }

      return { ok: true, value: 'saved' };
    },

    startSession(user: SessionUser): void {
      store._setUser(user);
    },
  })),
);
