import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionStore } from '../../session/session.store';
import { HomeStore } from './home.store';

@Component({
  selector: 'hd-no-drafts',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>No drafts here, chief.</h3>
    @if (loggedIn()) {
      <p>
        <strong
          >Maybe reset some search filters, or better yet...
          <a routerLink="/commish/draft/create">Create your own draft!</a></strong
        >
      </p>
    }
    <p>
      @if (store.filtersActive()) {
        <button type="button" (click)="store.resetFilters()">Reset All Filters</button>
      }
    </p>
  `,
})
export class NoDrafts {
  protected readonly store = inject(HomeStore);
  protected readonly loggedIn = inject(SessionStore).loggedIn;
}
