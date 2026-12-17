import { computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { patchState, signalStore, withComputed, withHooks, withState } from '@ngrx/signals';
import { filter } from 'rxjs';
import { screenData } from '../shared/current-url';

// sessionStorage is per tab, so a reload keeps the route
const STORAGE_KEY = 'hootdraft.previousRoute';

/**
 * Where the client sends a viewer who is done with an auth screen: the last route that is not an auth route, and
 * /home when there is none (W-06 in docs/flow-inventory.md). The app creates the store on start (app.config.ts),
 * so that it sees each route.
 *
 * Only an auth screen and the guard of an auth route may ask. On another screen, the last such route is that screen
 * itself.
 */
export const RouteHistoryStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({ lastRoute: sessionStorage.getItem(STORAGE_KEY) })),
  withComputed(({ lastRoute }) => ({
    previousUrl: computed(() => lastRoute() ?? '/home'),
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
          sessionStorage.setItem(STORAGE_KEY, event.urlAfterRedirects);
          patchState(store, { lastRoute: event.urlAfterRedirects });
        });
    },
  }),
);
