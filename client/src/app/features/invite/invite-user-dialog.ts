import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, maxLength } from '@angular/forms/signals';
import { SessionStore } from '../../session/session.store';
import { FieldErrors } from '../../shared/form/field-errors';
import { EMAIL_MESSAGES, emailRules, NAME_MESSAGES, nameRules } from '../../shared/form/messages';
import { ShowErrors } from '../../shared/form/show-errors';
import { ModalRef } from '../../shared/modal/modal.service';
import { ToastStore } from '../../shared/toast/toast.store';
import { Tooltip } from '../../shared/tooltip/tooltip';

/** The "Invite New User" dialog of "Invite A Friend" in the navigation. */
@Component({
  selector: 'hd-invite-user-dialog',
  imports: [FormField, FieldErrors, ShowErrors, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './invite-user-dialog.html',
})
export class InviteUserDialog {
  protected readonly modal = inject(ModalRef);
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastStore);

  protected readonly emailMessages = EMAIL_MESSAGES;
  protected readonly nameMessages = NAME_MESSAGES;
  protected readonly inProgress = signal(false);

  private readonly invitation = signal({ email: '', name: '', message: '' });
  protected readonly inviteForm = form(this.invitation, (path) => {
    emailRules(path.email);
    nameRules(path.name);
    maxLength(path.message, 255);
  });

  protected async invite(): Promise<void> {
    if (this.inviteForm().invalid() || this.inProgress()) {
      return;
    }

    const { email, name, message } = this.invitation();
    const trimmedName = name.trim();
    this.inProgress.set(true);
    const result = await this.session.invite({ email, name: trimmedName, message: message.trim() });
    this.inProgress.set(false);

    if (result.ok) {
      this.toasts.success(
        `${trimmedName} should get an email shortly inviting them to join. Good job!`,
      );
      this.modal.close(true);
    } else if (this.session.loggedIn()) {
      this.toasts.error(`Unable to invite user: ${result.message}`);
    } else {
      // The session ended, and the shared message says so
      this.modal.dismiss();
    }
  }
}
