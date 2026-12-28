import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DraftState } from './draft-state';
import { DraftStore } from './draft.store';

/**
 * The screen of a Draft route until its sub-ticket builds it: the shared panels of DraftState, and the placeholder
 * only while the Draft is loaded. A locked Draft, a load error and a connection problem show only their panel (W-09,
 * DRAFT-12).
 */
@Component({
  selector: 'hd-draft-placeholder',
  imports: [DraftState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-fluid v-offset-3">
      <hd-draft-state />
      @if (store.status() === 'loaded') {
        <h3>{{ screen() }}</h3>
        <p>This screen is not in the new client yet.</p>
      }
    </div>
  `,
})
export default class DraftPlaceholder {
  protected readonly store = inject(DraftStore);

  /** The screen's name, from the route's data */
  readonly screen = input.required<string>();
}
