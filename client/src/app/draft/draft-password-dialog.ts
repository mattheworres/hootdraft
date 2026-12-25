import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DraftPasswordStore } from '../api/draft-password';
import { SessionStore } from '../session/session.store';
import { ModalRef } from '../shared/modal/modal.service';
import type { ModalService } from '../shared/modal/modal.service';

/** The "Draft is password protected" dialog of route group 6A (PW-01 to PW-10). */
@Component({
  selector: 'hd-draft-password-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './draft-password-dialog.html',
  styles: `
    .modal-title {
      outline: 0;
    }
  `,
})
export class DraftPasswordDialog {
  protected readonly modal = inject<ModalRef<boolean>>(ModalRef);
  protected readonly session = inject(SessionStore);
  private readonly passwords = inject(DraftPasswordStore);
  private readonly router = inject(Router);

  /** The password the viewer entered last in this tab, as in the AngularJS client */
  protected readonly password = signal(this.passwords.password() ?? '');
  /** The viewer left the field, so an empty one shows its message */
  protected readonly touched = signal(false);

  protected enterPassword(event: Event): void {
    event.preventDefault();
    this.passwords.set(this.password());
    this.modal.close(true);
  }

  protected gotoLogin(event: Event): void {
    event.preventDefault();
    this.modal.dismiss();
    void this.router.navigateByUrl('/login');
  }
}

/**
 * Opens the Draft Password dialog. Entering a password closes it with a result, and the page reloads: the password
 * header of the next request opens the Draft (PW-02), or the Draft stays locked and the dialog shows again with the
 * wrong value (PW-03). Cancel, the ×, Escape and the backdrop dismiss it without a reload (PW-04, PW-10).
 */
export function showDraftPasswordDialog(modals: ModalService): void {
  const ref = modals.show<boolean>(DraftPasswordDialog);

  void ref.result.then((entered) => {
    if (entered === true) {
      window.location.reload();
    }
  });
}
