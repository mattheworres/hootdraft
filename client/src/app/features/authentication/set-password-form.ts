import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { FieldErrors } from '../../shared/form/field-errors';
import {
  CONFIRM_MESSAGES,
  confirmPasswordRules,
  PASSWORD_MESSAGES,
  passwordRules,
} from '../../shared/form/messages';
import { ShowErrors } from '../../shared/form/show-errors';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';

/**
 * The password form of Reset and Invitation setup. The screen puts its intro text inside the element, and names the
 * test IDs with `prefix`.
 */
@Component({
  selector: 'hd-set-password-form',
  imports: [FormField, FieldErrors, ShowErrors, ToggleSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: block' },
  templateUrl: './set-password-form.html',
})
export class SetPasswordForm {
  readonly prefix = input.required<string>();
  readonly heading = input.required<string>();
  readonly buttonClass = input.required<string>();
  readonly email = input.required<string | undefined>();
  readonly inProgress = input.required<boolean>();

  /** The new password, when the viewer submits a valid form. */
  readonly passwordChosen = output<string>();

  protected readonly passwordMessages = PASSWORD_MESSAGES;
  protected readonly confirmMessages = CONFIRM_MESSAGES;
  protected readonly showPassword = signal(false);

  private readonly passwords = signal({ password: '', confirm: '' });
  protected readonly passwordForm = form(this.passwords, (path) => {
    passwordRules(path.password);
    confirmPasswordRules(path.confirm, path.password);
  });

  protected readonly canSubmit = computed(() => this.passwordForm().valid() && !this.inProgress());

  protected submit(event: Event): void {
    event.preventDefault();

    if (this.canSubmit()) {
      this.passwordChosen.emit(this.passwords().password);
    }
  }
}
