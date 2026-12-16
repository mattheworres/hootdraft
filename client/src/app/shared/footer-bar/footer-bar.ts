import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CurrentUrl } from '../current-url';

@Component({
  selector: 'hd-footer-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!hidden()) {
      <nav class="navbar navbar-default navbar-fixed-bottom hidden-xs">
        <div class="container-fluid">
          <div class="col-xs-4">
            <p class="navbar-text">
              <a href="https://github.com/mattheworres/hootdraft">HootDraft v3.0.0</a>
            </p>
          </div>
          <div class="col-xs-4 navbar-header-middle">
            <p class="navbar-text">
              <a href="http://gplv3.fsf.org/" target="_blank">GNU GPL3 License</a>
            </p>
          </div>
          <div class="col-xs-4">
            <p class="navbar-text navbar-right">2010 &ndash; {{ year }} by Matthew Orres</p>
          </div>
        </div>
      </nav>
    }
  `,
})
export class FooterBar {
  private readonly currentUrl = inject(CurrentUrl);
  private readonly router = inject(Router);

  protected readonly year = new Date().getFullYear();
  protected readonly hidden = computed(() => {
    // The router state is not a signal, and it changes with the URL
    this.currentUrl.url();
    let route = this.router.routerState.snapshot.root;

    while (route.firstChild) {
      route = route.firstChild;
    }

    return route.data['usesWholeScreen'] === true;
  });
}
