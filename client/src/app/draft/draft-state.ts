import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ModalService } from '../shared/modal/modal.service';
import { showDraftPasswordDialog } from './draft-password-dialog';
import { DraftStore } from './draft.store';

/**
 * The panels that each route with a Draft ID shares (route group 6A of docs/flow-inventory.md): the load error
 * (W-07), the connection problem (DRAFT-12), the loading state, and the locked Draft (W-08). The markup matches
 * the AngularJS draftState component.
 */
@Component({
  selector: 'hd-draft-state',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './draft-state.html',
})
export class DraftState {
  protected readonly store = inject(DraftStore);
  private readonly modals = inject(ModalService);

  /** The panel that shows: a missing Draft shows the same one as any other load error */
  protected readonly panel = computed(() => {
    const status = this.store.status();

    return status === 'not-found' ? 'error' : status;
  });

  protected openPasswordDialog(event: Event): void {
    event.preventDefault();
    showDraftPasswordDialog(this.modals);
  }
}
