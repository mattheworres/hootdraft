import type { OnInit } from '@angular/core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { isNewEmail } from '../../domain/user';
import { RouteHistoryStore } from '../../session/route-history.store';
import { SessionStore } from '../../session/session.store';
import { Autofocus } from '../../shared/form/autofocus';
import { FieldErrors } from '../../shared/form/field-errors';
import { FormSubmitter } from '../../shared/form/form-submitter';
import {
  EMAIL_MESSAGES,
  emailRules,
  matchRules,
  NAME_MESSAGES,
  nameRules,
  NEW_CONFIRM_MESSAGES,
  NEW_PASSWORD_MESSAGES,
  optionalPasswordRules,
  PASSWORD_MESSAGES,
  passwordRules,
} from '../../shared/form/messages';
import { ShowErrors } from '../../shared/form/show-errors';
import { SectionLoading } from '../../shared/loading/section-loading';
import { ToastStore } from '../../shared/toast/toast.store';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';
import { Tooltip } from '../../shared/tooltip/tooltip';

/** Where the viewer goes, and what the toast says, after a change that ends the login session. */
const AFTER_LOGOUT = {
  passwordChanged: {
    route: '/login',
    message:
      'Since you changed your password, we had to log you out and log you back in again. But no biggie - just enter your new password now to login again.',
  },
  emailChanged: {
    route: '/home',
    message:
      'Your email was updated, so we logged you out. To log in again, click the link we emailed to your new address to verify it. See you soon!',
  },
};

@Component({
  selector: 'hd-profile',
  imports: [FormField, Autofocus, FieldErrors, SectionLoading, ShowErrors, ToggleSwitch, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FormSubmitter],
  templateUrl: './profile.html',
})
export default class Profile implements OnInit {
  private readonly session = inject(SessionStore);
  private readonly history = inject(RouteHistoryStore);
  private readonly toasts = inject(ToastStore);
  private readonly submitter = inject(FormSubmitter);
  private readonly router = inject(Router);

  protected readonly emailMessages = EMAIL_MESSAGES;
  protected readonly nameMessages = NAME_MESSAGES;
  protected readonly passwordMessages = PASSWORD_MESSAGES;
  protected readonly newPasswordMessages = NEW_PASSWORD_MESSAGES;
  protected readonly newConfirmMessages = NEW_CONFIRM_MESSAGES;
  protected readonly loading = signal(true);
  protected readonly showPassword = signal(false);
  protected readonly inProgress = this.submitter.inProgress;

  private readonly savedEmail = signal('');
  private readonly profile = signal({
    email: '',
    name: '',
    password: '',
    newPassword: '',
    newConfirmed: '',
  });
  protected readonly profileForm = form(this.profile, (path) => {
    emailRules(path.email);
    nameRules(path.name);
    passwordRules(path.password);
    optionalPasswordRules(path.newPassword);
    matchRules(path.newConfirmed, path.newPassword);
  });

  /** An invalid address is no change: the AngularJS client's field gave no model value for it. */
  protected readonly emailChangeWarningShown = computed(
    () => this.profileForm.email().valid() && isNewEmail(this.savedEmail(), this.profile().email),
  );

  protected readonly canSubmit = computed(() => this.profileForm().valid() && !this.inProgress());

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    const result = await this.session.loadProfile();

    if (result.ok) {
      const { email, name } = result.value;
      this.savedEmail.set(email);
      this.profile.update((current) => ({ ...current, email, name }));
    } else {
      this.toasts.error('Unable to load user profile');
    }

    this.loading.set(false);
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();

    if (!this.canSubmit()) {
      return;
    }

    const { email, password, newPassword } = this.profile();
    const name = this.profile().name.trim();
    const result = await this.submitter.run(() =>
      this.session.updateProfile({ email, name, password, newPassword }),
    );

    if (!result.ok) {
      this.toasts.error(result.message, 'Unable to update your user profile');

      return;
    }

    if (result.value === 'saved') {
      await this.router.navigateByUrl(this.history.previousUrl());
      this.toasts.info('User profile information updated!');
    } else {
      const { route, message } = AFTER_LOGOUT[result.value];
      await this.router.navigateByUrl(route);
      this.toasts.info(message);
    }
  }
}
