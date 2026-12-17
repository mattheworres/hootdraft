import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

/** An on and off switch, with the markup of the AngularJS client's angular-toggle-switch. */
@Component({
  selector: 'hd-toggle-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'toggle-switch',
    role: 'radio',
    tabindex: '0',
    '[attr.aria-checked]': 'checked()',
    '[attr.aria-label]': 'knobLabel()',
    '(click)': 'toggle()',
    '(keydown.space)': '$event.preventDefault(); toggle()',
  },
  template: `
    <div
      class="toggle-switch-animate"
      [class.switch-on]="checked()"
      [class.switch-off]="!checked()"
    >
      <span class="switch-left">On</span>
      <span class="knob">{{ knobLabel() }}</span>
      <span class="switch-right">Off</span>
    </div>
  `,
})
export class ToggleSwitch {
  readonly checked = model(false);
  readonly knobLabel = input.required<string>();

  protected toggle(): void {
    this.checked.update((checked) => !checked);
  }
}
