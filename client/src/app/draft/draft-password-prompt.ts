import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { CurrentUrl } from '../shared/current-url';
import { ModalService } from '../shared/modal/modal.service';
import { DraftPasswordDialog, showDraftPasswordDialog } from './draft-password-dialog';
import { DraftStore } from './draft.store';

/**
 * Opens the Draft Password dialog on each route of a locked Draft (PW-01, W-09), as the AngularJS client does with
 * its showPasswordModal event.
 */
@Component({
  selector: 'hd-draft-password-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class DraftPasswordPrompt {
  constructor() {
    const store = inject(DraftStore);
    const modals = inject(ModalService);
    const url = inject(CurrentUrl).url;

    effect(() => {
      // The status stays 'locked' from one route of the Draft to the next, so the route is a dependency too
      url();

      if (store.status() === 'locked') {
        untracked(() => {
          const alreadyOpen = modals
            .open()
            .some((modal) => modal.content.component === DraftPasswordDialog);

          if (!alreadyOpen) {
            showDraftPasswordDialog(modals);
          }
        });
      }
    });
  }
}
