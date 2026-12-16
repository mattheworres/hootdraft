import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { SessionStore } from './session.store';

/**
 * A route that shows what the session check on start found, so it waits for the answer. A fresh tab has no user
 * yet: without the wait, a logged-in viewer would get the anonymous screen.
 */
export const sessionCheckedGuard: CanActivateFn = async () => {
  await inject(SessionStore).sessionChecked();

  return true;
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
