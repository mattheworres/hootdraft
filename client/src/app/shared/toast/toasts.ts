import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastStore } from './toast.store';

/** The toast messages, with the markup of the AngularJS client's angular-toastr. */
@Component({
  selector: 'hd-toasts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- toastr adds the container only while a toast shows -->
    @if (store.toasts().length > 0) {
      <div id="toast-container" class="toast-top-right">
        @for (toast of store.toasts(); track toast.id) {
          <!-- A click anywhere on a toast closes it, as with toastr's tapToDismiss -->
          <div
            class="toast"
            [class]="'toast-' + toast.type"
            role="status"
            (click)="store.dismiss(toast.id)"
            (keydown.escape)="store.dismiss(toast.id)"
            (mouseenter)="store.hold(toast.id)"
            (mouseleave)="store.release(toast.id)"
          >
            <button type="button" class="toast-close-button" aria-label="Close">&times;</button>
            <div>
              @if (toast.title) {
                <div class="toast-title" [attr.aria-label]="toast.title">{{ toast.title }}</div>
              }
              <div class="toast-message" [attr.aria-label]="toast.message">{{ toast.message }}</div>
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class Toasts {
  protected readonly store = inject(ToastStore);
}
