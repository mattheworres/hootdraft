import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { SessionStore } from '../../session/session.store';
import { Autofocus } from '../../shared/form/autofocus';
import { FieldErrors } from '../../shared/form/field-errors';
import { FormSubmitter } from '../../shared/form/form-submitter';
import { EMAIL_MESSAGES, emailRules } from '../../shared/form/messages';
import { ShowErrors } from '../../shared/form/show-errors';
import { Recaptcha } from '../../shared/recaptcha/recaptcha';
import { ToastStore } from '../../shared/toast/toast.store';

@Component({
  selector: 'hd-lost-password',
  imports: [FormField, Autofocus, FieldErrors, Recaptcha, ShowErrors],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FormSubmitter],
  templateUrl: './lost-password.html',
})
export default class LostPassword {
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastStore);
  private readonly submitter = inject(FormSubmitter);
  private readonly recaptcha = viewChild(Recaptcha);

  protected readonly emailMessages = EMAIL_MESSAGES;
  protected readonly inProgress = this.submitter.inProgress;
  protected readonly recaptchaResponse = signal('');
  /** The email of the request, once the API has sent the Reset Key. The screen then shows it in place of the form. */
  protected readonly sentTo = signal<string | null>(null);

  private readonly request = signal({ email: '' });
  protected readonly lostForm = form(this.request, (path) => emailRules(path.email));

  protected readonly canSubmit = computed(
    () => this.lostForm().valid() && this.recaptchaResponse() !== '' && !this.inProgress(),
  );

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();

    if (!this.canSubmit()) {
      return;
    }

    const { email } = this.request();
    const recaptcha = this.recaptchaResponse();
    const result = await this.submitter.run(() =>
      this.session.requestPasswordReset({ email, recaptcha }),
    );

    if (!result.ok) {
      // The API accepts a response once
      this.recaptcha()?.reset();
      this.toasts.error(result.message, 'Unable to Request New Password');

      return;
    }

    this.sentTo.set(email);
    this.toasts.info('Reset password email sent');
  }
}
