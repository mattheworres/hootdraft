import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { SessionStore } from '../../session/session.store';
import { Autofocus } from '../../shared/form/autofocus';
import { FieldErrors } from '../../shared/form/field-errors';
import {
  EMAIL_MESSAGES,
  emailRules,
  NAME_MESSAGES,
  nameRules,
  PASSWORD_MESSAGES,
  passwordRules,
} from '../../shared/form/messages';
import { ShowErrors } from '../../shared/form/show-errors';
import { WorkingModalService } from '../../shared/modal/working-modal';
import { Recaptcha } from '../../shared/recaptcha/recaptcha';
import { ToastStore } from '../../shared/toast/toast.store';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';
import { Tooltip } from '../../shared/tooltip/tooltip';

@Component({
  selector: 'hd-register',
  imports: [FormField, Autofocus, FieldErrors, Recaptcha, ShowErrors, ToggleSwitch, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.html',
})
export default class Register {
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastStore);
  private readonly working = inject(WorkingModalService);
  private readonly recaptcha = viewChild(Recaptcha);

  protected readonly emailMessages = EMAIL_MESSAGES;
  protected readonly nameMessages = NAME_MESSAGES;
  protected readonly passwordMessages = PASSWORD_MESSAGES;
  protected readonly confirmMessages = {
    required: 'You must confirm your password',
    match: 'Passwords do not match.',
  };
  protected readonly showPassword = signal(false);
  protected readonly inProgress = signal(false);
  protected readonly recaptchaResponse = signal('');
  /** Set once the API has the registration. The screen then shows it in place of the form. */
  protected readonly registered = signal<{ name: string; email: string } | null>(null);

  private readonly account = signal({ email: '', name: '', password: '', confirm: '' });
  protected readonly registerForm = form(this.account, (path) => {
    emailRules(path.email);
    nameRules(path.name);
    passwordRules(path.password);
    required(path.confirm);
    validate(path.confirm, ({ value, valueOf }) =>
      value() === valueOf(path.password) ? null : { kind: 'match' },
    );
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
    this.inProgress.set(true);
    this.working.open();
    this.toasts.clear();
    const result = await this.session.register({ email, name, password, recaptcha });
    this.working.close();
    this.inProgress.set(false);

    if (!result.registered) {
      this.recaptcha()?.reset();
      this.toasts.error(result.message, 'Unable to register');

      return;
    }

    this.registered.set({ name, email });
    this.toasts.info('We sent you an email to verify your address');
  }
}
