import type { OnInit } from '@angular/core';
import { Directive, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { EmailedKey } from '../../domain/user';
import { emailedKey } from '../../domain/user';
import { SessionStore } from '../../session/session.store';
import { FormSubmitter } from '../../shared/form/form-submitter';
import { ToastStore } from '../../shared/toast/toast.store';

/**
 * The logic of the two screens that take a Reset Key from an emailed link and set a password: Reset and Invitation
 * setup. A screen provides its own FormSubmitter, and adds its template and the title of the toast for a refused password.
 */
@Directive()
export abstract class SetPasswordScreen implements OnInit {
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastStore);
  private readonly submitter = inject(FormSubmitter);
  private readonly router = inject(Router);

  readonly email = input<string>();
  readonly key = input<string>();

  protected abstract readonly refusedTitle: string;

  protected readonly inProgress = this.submitter.inProgress;
  protected readonly checking = signal(true);
  protected readonly keyAccepted = signal(false);

  private link(): EmailedKey {
    return emailedKey(this.email(), this.key());
  }

  ngOnInit(): void {
    void this.checkKey();
  }

  private async checkKey(): Promise<void> {
    const { email, key } = this.link();

    // AngularJS meant this branch too, but tested for null, which its router never gives
    if (email === '' || key === '') {
      this.toasts.error('Invalid Reset Key or email');
    } else {
      this.keyAccepted.set((await this.session.checkResetKey({ email, key })).ok);
    }

    this.checking.set(false);
  }

  protected async setPassword(password: string): Promise<void> {
    const result = await this.submitter.run(() => this.session.setPassword(this.link(), password));

    if (!result.ok) {
      this.toasts.error(result.message, this.refusedTitle);

      return;
    }

    await this.router.navigateByUrl('/home');
    this.toasts.info("Your password has been set and you've been logged in. Welcome!");
  }
}
