import { A11yModule } from '@angular/cdk/a11y';
import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DOCUMENT, effect, inject } from '@angular/core';
import { ModalService } from './modal.service';

// Bootstrap 3's z-index of the first backdrop and modal. Each further modal goes above the last.
const BACKDROP_Z = 1040;
const MODAL_Z = 1050;
const Z_STEP = 10;

function backdropZ(index: number): number {
  return BACKDROP_Z + index * Z_STEP;
}

function modalZ(index: number): number {
  return MODAL_Z + index * Z_STEP;
}

/** Renders each open modal with the markup of the AngularJS client's ui-bootstrap modals. */
@Component({
  selector: 'hd-modal-host',
  imports: [NgComponentOutlet, A11yModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (modal of modals.open(); track modal.id) {
      <div class="modal-backdrop fade in" [style.z-index]="backdropZ($index)"></div>
      <div
        class="modal fade in"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [style.z-index]="modalZ($index)"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        (click)="modal.dismissOnBackdropClick($event)"
        (keydown.escape)="modal.dismissOnEscape()"
      >
        <div
          class="modal-dialog"
          [class.modal-sm]="modal.content.options.size === 'sm'"
          [class.modal-lg]="modal.content.options.size === 'lg'"
        >
          <div class="modal-content">
            <ng-container
              *ngComponentOutlet="
                modal.content.component;
                inputs: modal.content.options.inputs;
                injector: modal.injector
              "
            />
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .modal {
      display: block;
    }
  `,
})
export class ModalHost {
  protected readonly modals = inject(ModalService);
  protected readonly backdropZ = backdropZ;
  protected readonly modalZ = modalZ;

  constructor() {
    const body = inject(DOCUMENT).body;

    effect(() => body.classList.toggle('modal-open', this.modals.open().length > 0));
  }
}
