import type { CanActivateFn, Route, Routes } from '@angular/router';
import {
  adminGuard,
  anonymousGuard,
  commissionerGuard,
  sessionCheckedGuard,
} from './session/guards';
import type { ScreenData } from './shared/current-url';

/** The routes with one of these guards need a login. The other routes are public. */
const LOGIN_GUARDS: CanActivateFn[] = [commissionerGuard, adminGuard];

function requiresLogin(canActivate: CanActivateFn[]): boolean {
  return canActivate.some((guard) => LOGIN_GUARDS.includes(guard));
}

/**
 * A route of a screen. Without `loadComponent` it shows a placeholder, for a screen that a later phase of
 * AngularRewrite.md builds.
 */
function screen(
  path: string,
  name: string,
  canActivate: CanActivateFn[] = [],
  {
    usesWholeScreen = false,
    loadComponent = () => import('./features/placeholder/placeholder'),
  }: { usesWholeScreen?: boolean; loadComponent?: Route['loadComponent'] } = {},
): Route {
  const data: ScreenData = {
    screen: name,
    requiresLogin: requiresLogin(canActivate),
    usesWholeScreen,
  };

  return { path, loadComponent, data, canActivate };
}

const AUTH_ROUTE_DATA: ScreenData = { authRoute: true };

/** A screen for an anonymous viewer only. */
function anonymousScreen(path: string, loadComponent: Route['loadComponent']): Route {
  return { path, loadComponent, canActivate: [anonymousGuard], data: AUTH_ROUTE_DATA };
}

/** A screen for a logged-in Commissioner that, like the auth screens, is no "previous route". */
function commissionerAuthScreen(
  path: string,
  name: string,
  loadComponent: Route['loadComponent'],
): Route {
  const canActivate = [commissionerGuard];
  const data: ScreenData = {
    screen: name,
    requiresLogin: requiresLogin(canActivate),
    authRoute: true,
  };

  return { path, loadComponent, canActivate, data };
}

/** An anonymous screen of an emailed link. An optional email and key, `/x/:email?/:key?` in the AngularJS router, is three routes here. */
function anonymousLinkScreen(path: string, loadComponent: Route['loadComponent']): Route[] {
  return [path, `${path}/:email`, `${path}/:email/:key`].map((route) =>
    anonymousScreen(route, loadComponent),
  );
}

const homeComponent = () => import('./features/home/home');

// The Draft routes keep their placeholder inside the shared part of route group 6A (ticket 06b)
function draftScreen(
  path: string,
  name: string,
  options: { usesWholeScreen?: boolean } = {},
): Route {
  const loadComponent = () => import('./draft/draft-placeholder');

  return screen(path, name, [], { ...options, loadComponent });
}

// The 26 URLs of the AngularJS client (app/features/*/*.routes.js), unchanged
export const routes: Routes = [
  screen('', 'Home', [sessionCheckedGuard], { loadComponent: homeComponent }),
  screen('home', 'Home', [sessionCheckedGuard], { loadComponent: homeComponent }),

  anonymousScreen('login', () => import('./features/authentication/login')),
  anonymousScreen('lostPassword', () => import('./features/authentication/lost-password')),
  ...anonymousLinkScreen('resetPassword', () => import('./features/authentication/reset-password')),
  anonymousScreen('register', () => import('./features/authentication/register')),
  ...anonymousLinkScreen('verify', () => import('./features/authentication/verify-email')),
  commissionerAuthScreen('profile', 'Profile', () => import('./features/authentication/profile')),
  ...anonymousLinkScreen('inviteSetup', () => import('./features/authentication/invite-setup')),

  screen('draft/:draft_id', 'Draft', [], {
    loadComponent: () => import('./features/draft-index/draft-index'),
  }),
  draftScreen('draft/:draft_id/board', 'Draft Board', { usesWholeScreen: true }),
  draftScreen('draft/:draft_id/depth_chart', 'Depth Chart', { usesWholeScreen: true }),
  draftScreen('draft/:draft_id/trades', 'Trades'),
  draftScreen('draft/:draft_id/stats', 'Draft Stats'),
  draftScreen('draft/:draft_id/picks/manager', 'Picks by Manager'),
  draftScreen('draft/:draft_id/picks/round', 'Picks by Round'),
  draftScreen('draft/:draft_id/search', 'Search'),

  screen('commish/draft/create', 'Create Draft', [commissionerGuard]),
  screen('commish/draft/:draft_id/edit', 'Edit Draft', [commissionerGuard]),
  screen('commish/draft/:draft_id/timers', 'Round Times', [commissionerGuard]),
  screen('commish/draft/:draft_id/trades/add', 'Add Trade', [commissionerGuard]),
  screen('commish/draft/:draft_id/picks/add', 'Add Pick', [commissionerGuard]),
  screen('commish/draft/:draft_id/picks/edit', 'Edit Pick', [commissionerGuard]),

  screen('admin/users', 'Users', [adminGuard]),
  screen('admin/proplayers', 'Player Data', [adminGuard]),
  screen('admin/stats', 'Draft Stats', [adminGuard]),

  // An unknown URL goes to /home (W-05 in docs/flow-inventory.md)
  { path: '**', redirectTo: 'home' },
];
