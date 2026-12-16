import type { CanActivateFn, Route, Routes } from '@angular/router';
import { adminGuard, commissionerGuard, sessionCheckedGuard } from './session/guards';

/** The routes with one of these guards need a login. The other routes are public. */
const LOGIN_GUARDS: CanActivateFn[] = [commissionerGuard, adminGuard];

/**
 * A route of a screen that a later phase of AngularRewrite.md builds. Until then it shows a placeholder. Each phase
 * replaces `loadComponent` with the screen's own component.
 */
function screen(
  path: string,
  name: string,
  canActivate: CanActivateFn[] = [],
  { usesWholeScreen = false } = {},
): Route {
  return {
    path,
    loadComponent: () => import('./features/placeholder/placeholder'),
    data: {
      screen: name,
      requiresLogin: canActivate.some((guard) => LOGIN_GUARDS.includes(guard)),
      usesWholeScreen,
    },
    canActivate,
  };
}

/** An optional email and key, `/x/:email?/:key?` in the AngularJS router, is three routes here. */
function withOptionalEmailAndKey(
  path: string,
  name: string,
  canActivate: CanActivateFn[] = [],
): Route[] {
  return [
    screen(path, name, canActivate),
    screen(`${path}/:email`, name, canActivate),
    screen(`${path}/:email/:key`, name, canActivate),
  ];
}

// The 26 URLs of the AngularJS client (app/features/*/*.routes.js), unchanged
export const routes: Routes = [
  screen('', 'Home', [sessionCheckedGuard]),
  screen('home', 'Home', [sessionCheckedGuard]),

  screen('login', 'Login', [sessionCheckedGuard]),
  screen('lostPassword', 'Lost Password', [sessionCheckedGuard]),
  ...withOptionalEmailAndKey('resetPassword', 'Reset Password', [sessionCheckedGuard]),
  screen('register', 'Register', [sessionCheckedGuard]),
  ...withOptionalEmailAndKey('verify', 'Verify Email', [sessionCheckedGuard]),
  screen('profile', 'Profile', [commissionerGuard]),
  ...withOptionalEmailAndKey('inviteSetup', 'Invite Setup', [sessionCheckedGuard]),

  screen('draft/:draft_id', 'Draft'),
  screen('draft/:draft_id/board', 'Draft Board', [], { usesWholeScreen: true }),
  screen('draft/:draft_id/depth_chart', 'Depth Chart', [], { usesWholeScreen: true }),
  screen('draft/:draft_id/trades', 'Trades'),
  screen('draft/:draft_id/stats', 'Draft Stats'),
  screen('draft/:draft_id/picks/manager', 'Picks by Manager'),
  screen('draft/:draft_id/picks/round', 'Picks by Round'),
  screen('draft/:draft_id/search', 'Search'),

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
