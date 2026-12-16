import type { Type } from '@angular/core';
import { Injectable, Injector, inject, signal } from '@angular/core';

export interface ModalOptions {
  /** `sm` or `lg` for `.modal-sm` and `.modal-lg`. The default is Bootstrap's middle width. */
  size?: 'sm' | 'lg';
  /** False: a click on the backdrop does not close the modal */
  closeOnBackdrop?: boolean;
  /** False: Escape does not close the modal */
  closeOnEscape?: boolean;
  inputs?: Record<string, unknown>;
}

export class ModalRef<R = unknown> {
  readonly result: Promise<R | undefined>;
  private settle!: (value: R | undefined) => void;

  constructor(private readonly onSettled: () => void) {
    this.result = new Promise((resolve) => (this.settle = resolve));
  }

  close(value: R): void {
    this.settle(value);
    this.onSettled();
  }

  /** Closes the modal without a result: Cancel, ×, Escape, or the backdrop. */
  dismiss(): void {
    this.settle(undefined);
    this.onSettled();
  }
}

export class OpenModal {
  constructor(
    readonly id: number,
    readonly ref: { dismiss(): void },
    readonly injector: Injector,
    readonly content: { component: Type<unknown>; options: ModalOptions },
  ) {}

  dismissOnBackdropClick(event: MouseEvent): void {
    // The `.modal` element covers the screen around the dialog, so a click on it itself is a click on the backdrop
    if (event.target === event.currentTarget && this.content.options.closeOnBackdrop !== false) {
      this.ref.dismiss();
    }
  }

  // The focus trap keeps the focus in the top modal, so its Escape reaches only that modal
  dismissOnEscape(): void {
    if (this.content.options.closeOnEscape !== false) {
      this.ref.dismiss();
    }
  }
}

/**
 * Opens a component in a Bootstrap 3 modal. ModalHost renders the open modals. The component gets the modal's
 * ModalRef from its injector.
 */
@Injectable({ providedIn: 'root' })
export class ModalService {
  private readonly injector = inject(Injector);
  private readonly modals = signal<OpenModal[]>([]);
  private nextId = 1;

  readonly open = this.modals.asReadonly();

  show<R = unknown>(component: Type<unknown>, options: ModalOptions = {}): ModalRef<R> {
    const id = this.nextId;
    this.nextId += 1;
    const ref = new ModalRef<R>(() =>
      this.modals.update((modals) => modals.filter((modal) => modal.id !== id)),
    );
    const injector = Injector.create({
      providers: [{ provide: ModalRef, useValue: ref }],
      parent: this.injector,
    });

    this.modals.update((modals) => [
      ...modals,
      new OpenModal(id, ref, injector, { component, options }),
    ]);

    return ref;
  }
}
