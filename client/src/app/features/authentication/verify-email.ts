import type { OnInit } from '@angular/core';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { emailedKey } from '../../domain/user';
import { SessionStore } from '../../session/session.store';
import { WorkingModalService } from '../../shared/modal/working-modal';
import { ToastStore } from '../../shared/toast/toast.store';

// The AngularJS client's times: the bar fills in the first, and the screen waits the second after the answer
const PROGRESS_MS = 3100;
const PROGRESS_STEP_MS = 100;
const SUCCESS_WAIT_MS = 3500;

/** The screen of the emailed link: it sends the Email Verification Key and logs the new user in. */
@Component({
  selector: 'hd-verify-email',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './verify-email.html',
})
export default class EmailVerification implements OnInit {
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastStore);
  private readonly working = inject(WorkingModalService);
  private readonly router = inject(Router);

  /** From the route. A link without them is sent as it is, and the API refuses it. */
  readonly email = input<string>();
  readonly key = input<string>();

  protected readonly failed = signal(false);

  ngOnInit(): void {
    void this.submitKey();
  }

  private async submitKey(): Promise<void> {
    this.working.open(PROGRESS_MS, PROGRESS_STEP_MS);
    this.toasts.clear();
    const result = await this.session.submitEmailVerificationKey(
      emailedKey(this.email(), this.key()),
    );

    if (!result.ok) {
      this.working.close();
      this.failed.set(true);
      this.toasts.error(result.message, 'Unable to verify your email');

      return;
    }

    await new Promise((resolve) => setTimeout(resolve, SUCCESS_WAIT_MS));
    this.working.close();
    this.session.startSession(result.value);
    await this.router.navigateByUrl('/home');
    this.toasts.info('Your email is now verified, and you are now logged in. Welcome!');
  }
}
