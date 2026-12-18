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
import { FormSubmitter } from '../../shared/form/form-submitter';
import { FieldErrors } from '../../shared/form/field-errors';
import {
  CONFIRM_MESSAGES,
  confirmPasswordRules,
  EMAIL_MESSAGES,
  emailRules,
  NAME_MESSAGES,
  nameRules,
  PASSWORD_MESSAGES,
  passwordRules,
} from '../../shared/form/messages';
import { ShowErrors } from '../../shared/form/show-errors';
import { Recaptcha } from '../../shared/recaptcha/recaptcha';
import { ToastStore } from '../../shared/toast/toast.store';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';
import { Tooltip } from '../../shared/tooltip/tooltip';

@Component({
  selector: 'hd-register',
  imports: [FormField, Autofocus, FieldErrors, Recaptcha, ShowErrors, ToggleSwitch, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FormSubmitter],
  templateUrl: './register.html',
})
export default class Register {
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastStore);
  private readonly submitter = inject(FormSubmitter);
  private readonly recaptcha = viewChild(Recaptcha);

  protected readonly emailMessages = EMAIL_MESSAGES;
  protected readonly nameMessages = NAME_MESSAGES;
  protected readonly passwordMessages = PASSWORD_MESSAGES;
  protected readonly confirmMessages = CONFIRM_MESSAGES;
  protected readonly showPassword = signal(false);
  protected readonly inProgress = this.submitter.inProgress;
  protected readonly recaptchaResponse = signal('');
  /** Set once the API has the registration. The screen then shows it in place of the form. */
  protected readonly registered = signal<{ name: string; email: string } | null>(null);

  private readonly account = signal({ email: '', name: '', password: '', confirm: '' });
  protected readonly registerForm = form(this.account, (path) => {
    emailRules(path.email);
    nameRules(path.name);
    passwordRules(path.password);
    confirmPasswordRules(path.confirm, path.password);
  });

  protected readonly canSubmit = computed(
    () => this.registerForm().valid() && this.recaptchaResponse() !== '' && !this.inProgress(),
  );

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();

    if (!this.canSubmit()) {
      return;
    }

    const { email, password } = this.account();
    const name = this.account().name.trim();
    const recaptcha = this.recaptchaResponse();
    const result = await this.submitter.run(() =>
      this.session.register({ email, name, password, recaptcha }),
    );

    if (!result.ok) {
      this.recaptcha()?.reset();
      this.toasts.error(result.message, 'Unable to register');

      return;
    }

    this.registered.set({ name, email });
    this.toasts.info('We sent you an email to verify your address');
  }
}
