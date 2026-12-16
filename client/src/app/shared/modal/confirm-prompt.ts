import { ChangeDetectionStrategy, Component, inject, Injectable, input } from '@angular/core';
import { ModalRef, ModalService } from './modal.service';

@Component({
  selector: 'hd-confirm-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-header">
      <!-- The AngularJS × called a method that did not exist (W-10). Here it closes, as Cancel does. -->
      <button type="button" class="close" (click)="modal.dismiss()">
        <span aria-hidden="true">&times;</span><span class="sr-only">Close</span>
      </button>
      <h3 class="modal-title">{{ title() }}</h3>
    </div>
    <div class="modal-body">
      <div class="row">
        <div class="col-xs-1">
          <i class="fa fa-2x" [class]="iconClass()"></i>
        </div>
        <div class="col-xs-11">
          <h4>{{ message() }}</h4>
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-default" (click)="modal.dismiss()">Cancel</button>
      <button type="button" class="btn btn-primary" (click)="modal.close(true)">
        {{ confirmButtonText() }}
      </button>
    </div>
  `,
})
export class ConfirmPrompt {
  protected readonly modal = inject<ModalRef<boolean>>(ModalRef);

  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly iconClass = input.required<string>();
  readonly confirmButtonText = input.required<string>();
}

export interface ConfirmOptions {
  message: string;
  title?: string;
  /** A Font Awesome class, for example `fa-trash` */
  iconClass?: string;
  confirmButtonText?: string;
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly modals = inject(ModalService);

  /** True when the viewer selects the action button. */
  async confirm(options: ConfirmOptions): Promise<boolean> {
    const ref = this.modals.show<boolean>(ConfirmPrompt, {
      inputs: {
        message: options.message,
        title: options.title ?? 'Are you sure?',
        iconClass: options.iconClass ?? 'fa-question',
        confirmButtonText: options.confirmButtonText ?? 'Yes',
      },
    });

    return (await ref.result) === true;
  }
}
