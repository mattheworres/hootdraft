import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { Data } from '@angular/router';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

/** What a route says about its screen (app.routes.ts). */
export interface ScreenData extends Data {
  readonly screen?: string;
  readonly requiresLogin?: boolean;
  readonly usesWholeScreen?: boolean;
  /** A viewer only passes through an auth route to log in or to edit the account, so it is no "previous route". */
  readonly authRoute?: boolean;
}

/** The data of the route whose screen shows. */
export function screenData(router: Router): ScreenData {
  let route = router.routerState.snapshot.root;

  while (route.firstChild) {
    route = route.firstChild;
  }

  return route.data;
}

@Injectable({ providedIn: 'root' })
export class CurrentUrl {
  private readonly router = inject(Router);

  readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
}
