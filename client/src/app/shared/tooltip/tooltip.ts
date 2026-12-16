import type { ConnectedPosition, OverlayRef } from '@angular/cdk/overlay';
import { Overlay } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import type { OnDestroy } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

const POSITIONS: Record<TooltipPlacement, ConnectedPosition> = {
  top: { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom' },
  bottom: { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top' },
  left: { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center' },
  right: { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center' },
};

@Component({
  selector: 'hd-tooltip-popup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Bootstrap places a .tooltip absolutely. In the overlay pane it must take up space, so the pane can measure it.
  styles: `
    .tooltip {
      position: relative;
    }
  `,
  template: `
    <div class="tooltip in" [class]="placement()" role="tooltip">
      <div class="tooltip-arrow"></div>
      <div class="tooltip-inner">{{ text() }}</div>
    </div>
  `,
})
export class TooltipPopup {
  readonly text = input.required<string>();
  readonly placement = input.required<TooltipPlacement>();
}

/** Shows a text in a Bootstrap 3 tooltip while the pointer or the focus is on the element. */
@Directive({
  selector: '[hdTooltip]',
  host: {
    '(mouseenter)': 'show()',
    '(focus)': 'show()',
    '(mouseleave)': 'hide()',
    '(blur)': 'hide()',
  },
})
export class Tooltip implements OnDestroy {
  private readonly overlay = inject(Overlay);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private overlayRef: OverlayRef | null = null;

  readonly text = input.required<string>({ alias: 'hdTooltip' });
  readonly tooltipPlacement = input<TooltipPlacement>('top');
  readonly tooltipEnabled = input(true);

  protected show(): void {
    if (!this.tooltipEnabled() || this.overlayRef) {
      return;
    }

    this.overlayRef = this.overlay.create({
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(this.element)
        .withPositions([POSITIONS[this.tooltipPlacement()]]),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });

    const popup = this.overlayRef.attach(new ComponentPortal(TooltipPopup));
    popup.setInput('text', this.text());
    popup.setInput('placement', this.tooltipPlacement());
  }

  protected hide(): void {
    this.overlayRef?.dispose();
    this.overlayRef = null;
  }

  ngOnDestroy(): void {
    this.hide();
  }
}
