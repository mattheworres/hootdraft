import type { OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  Injectable,
  input,
  signal,
} from '@angular/core';
import type { ModalRef } from './modal.service';
import { ModalService } from './modal.service';

/** The "Working . . ." dialog that blocks the screen while a save runs. */
@Component({
  selector: 'hd-working-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-header">
      <h2>Working . . .</h2>
    </div>
    <div class="modal-body">
      <div class="progress">
        <div
          class="progress-bar progress-bar-striped"
          [class.active]="untimed()"
          role="progressbar"
          aria-label="Working"
          [attr.aria-valuenow]="progress()"
          aria-valuemin="0"
          aria-valuemax="100"
          [style.width.%]="progress()"
        ></div>
      </div>
    </div>
  `,
})
export class WorkingModal implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  /** How long the save usually takes. Zero shows an empty, moving bar. */
  readonly typicalMs = input.required<number>();
  readonly stepMs = input.required<number>();

  protected readonly progress = signal(0);
  protected readonly untimed = () => this.typicalMs() <= 0;

  ngOnInit(): void {
    // Without a typical time, the AngularJS bar has no width: only its stripes move
    if (this.untimed()) {
      return;
    }

    // The AngularJS client's steps: the bar fills in about the typical time
    const step = Math.round((this.stepMs() / this.typicalMs()) * 1000) / 10;
    const timer = setInterval(() => {
      this.progress.update((progress) => Math.min(progress + step, 100));

      if (this.progress() >= 100) {
        clearInterval(timer);
      }
    }, this.stepMs());

    this.destroyRef.onDestroy(() => clearInterval(timer));
  }
}

@Injectable({ providedIn: 'root' })
export class WorkingModalService {
  private readonly modals = inject(ModalService);
  private current: ModalRef | null = null;

  open(typicalMs = 100, stepMs = 250): void {
    this.close();
    this.current = this.modals.show(WorkingModal, {
      size: 'sm',
      closeOnBackdrop: false,
      closeOnEscape: false,
      inputs: { typicalMs, stepMs },
    });
  }

  close(): void {
    this.current?.dismiss();
    this.current = null;
  }
}
