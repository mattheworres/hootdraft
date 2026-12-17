import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, maxLength, minLength, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { RouteHistoryStore } from '../../session/route-history.store';
import { SessionStore } from '../../session/session.store';
import { Autofocus } from '../../shared/form/autofocus';
import { FieldErrors } from '../../shared/form/field-errors';
import { ShowErrors } from '../../shared/form/show-errors';
import { EMAIL_MESSAGES, emailRules, PASSWORD_MESSAGES } from '../../shared/form/messages';
import { WorkingModalService } from '../../shared/modal/working-modal';
import { ToastStore } from '../../shared/toast/toast.store';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';

@Component({
  selector: 'hd-login',
  imports: [FormField, RouterLink, Autofocus, FieldErrors, ShowErrors, ToggleSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
})
export default class Login {
  private readonly session = inject(SessionStore);
  private readonly history = inject(RouteHistoryStore);
  private readonly toasts = inject(ToastStore);
  private readonly working = inject(WorkingModalService);
  private readonly router = inject(Router);

  protected readonly emailMessages = EMAIL_MESSAGES;
  protected readonly passwordMessages = PASSWORD_MESSAGES;
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly inProgress = signal(false);

  private readonly credentials = signal({ email: '', password: '' });
  protected readonly loginForm = form(this.credentials, (path) => {
    emailRules(path.email);
    required(path.password);
    minLength(path.password, 8);
    maxLength(path.password, 255);
  });

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);

    if (this.loginForm().invalid() || this.inProgress()) {
      return;
    }

    this.inProgress.set(true);
    this.working.open();
    this.toasts.clear();
    const result = await this.session.logIn(this.credentials());
    this.working.close();
    this.inProgress.set(false);

    if (!result.loggedIn) {
      this.toasts.error(result.message, 'Unable to Login');

      return;
    }

    await this.router.navigateByUrl(this.history.previousUrl());
    this.toasts.success(`Welcome back, ${this.session.user()?.name}!`, 'Logged In');
  }
}
