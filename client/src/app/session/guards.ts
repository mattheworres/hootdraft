import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { ToastStore } from '../shared/toast/toast.store';
import { RouteHistoryStore } from './route-history.store';
import { SessionStore } from './session.store';

/**
 * A route that shows what the session check on start found, so it waits for the answer. A fresh tab has no user
 * yet: without the wait, a logged-in viewer would get the anonymous screen.
 */
export const sessionCheckedGuard: CanActivateFn = async () => {
  await inject(SessionStore).sessionChecked();

  return true;
};

/** An auth screen is for an anonymous viewer. A logged-in one is told so, and goes to the previous route. */
export const anonymousGuard: CanActivateFn = async () => {
  const session = inject(SessionStore);
  const history = inject(RouteHistoryStore);
  const toasts = inject(ToastStore);
  const router = inject(Router);

  await session.sessionChecked();

  const user = session.user();

  if (user === null) {
    return true;
  }

  toasts.info(`Already logged in as ${user.name}.`, 'Logged In');

  return router.parseUrl(history.previousUrl());
};

/** A Commissioner route needs a login. An anonymous viewer goes to /login (W-01 in docs/flow-inventory.md). */
export const commissionerGuard: CanActivateFn = async () => {
  const session = inject(SessionStore);
  const router = inject(Router);

  await session.sessionChecked();

  return session.loggedIn() || router.parseUrl('/login');
};

/** An Admin route: an anonymous viewer goes to /login, and a Commissioner to /home (W-03). */
export const adminGuard: CanActivateFn = async () => {
  const session = inject(SessionStore);
  const router = inject(Router);

  await session.sessionChecked();

  const user = session.user();

  if (user === null) {
    return router.parseUrl('/login');
  }

  return user.isAdmin || router.parseUrl('/home');
};
