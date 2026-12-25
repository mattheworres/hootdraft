import { computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { patchState, signalStore, withComputed, withHooks, withState } from '@ngrx/signals';
import { filter } from 'rxjs';
import { screenData } from '../shared/current-url';

// sessionStorage is per tab, so a reload keeps the route
const STORAGE_KEY = 'hootdraft.previousRoute';

interface RoutePair {
  /** The last route that is not an auth route. */
  current: string | null;
  /** The route before `current`. */
  previous: string | null;
}

const NO_ROUTES: RoutePair = { current: null, previous: null };

function storedRoutes(): RoutePair {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as RoutePair | null;

    return stored ?? NO_ROUTES;
  } catch {
    // A tab that loaded an earlier build stored a plain URL, not this JSON
    return NO_ROUTES;
  }
}

/**
 * Where the client sends a viewer who is done with an auth screen: the last route that is not an auth route, and
 * /home when there is none (W-06 in docs/flow-inventory.md). A Draft screen asks for the route before the current
 * one instead, so that a redirect does not send the viewer back to the screen that shows. The app creates the
 * store on start (app.config.ts), so that it sees each route.
 */
export const RouteHistoryStore = signalStore(
  { providedIn: 'root' },
  withState(storedRoutes),
  withComputed(({ current, previous }) => ({
    /** For an auth screen and its guards: the last route that is not an auth route. */
    previousUrl: computed(() => current() ?? '/home'),
    /** For a Draft screen: the route before the current one, and /home when there is none (W-06). */
    routeBeforeCurrent: computed(() => previous() ?? '/home'),
  })),
  withHooks({
    onInit(store, router = inject(Router), destroyRef = inject(DestroyRef)) {
      router.events
        .pipe(
          filter((event) => event instanceof NavigationEnd),
          filter(() => !screenData(router).authRoute),
          takeUntilDestroyed(destroyRef),
        )
        .subscribe((event) => {
          const url = event.urlAfterRedirects;

          // A guard that returns to the current route must not make it its own previous route
          if (url === store.current()) {
            return;
          }

          const routes: RoutePair = { current: url, previous: store.current() };
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(routes));
          patchState(store, routes);
        });
    },
  }),
);
