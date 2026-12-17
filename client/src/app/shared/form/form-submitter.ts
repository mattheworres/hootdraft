import { inject, Injectable, signal } from '@angular/core';
import { WorkingModalService } from '../modal/working-modal';
import { ToastStore } from '../toast/toast.store';

/** Not provided in root: each form screen provides its own, so `inProgress` belongs to that form. */
@Injectable()
export class FormSubmitter {
  private readonly working = inject(WorkingModalService);
  private readonly toasts = inject(ToastStore);

  private readonly running = signal(false);
  readonly inProgress = this.running.asReadonly();

  /** Runs `request` while `inProgress` is true and the working modal shows. Gives what the request gives. */
  async run<T>(request: () => Promise<T>): Promise<T> {
    this.running.set(true);
    this.working.open();
    this.toasts.clear();

    try {
      return await request();
    } finally {
      this.working.close();
      this.running.set(false);
    }
  }
}
