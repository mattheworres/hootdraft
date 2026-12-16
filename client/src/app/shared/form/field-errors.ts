import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';

/**
 * The validation message of a field, after the viewer left the field or sent the form. One message at a time: the
 * first validator of the field that fails.
 */
@Component({
  selector: 'hd-field-errors',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: block' },
  template: `
    @if (message(); as text) {
      <span class="help-block">{{ text }}</span>
    }
  `,
})
export class FieldErrors {
  readonly field = input.required<FieldTree<string>>();
  /** The message for each validator, by the kind of its error */
  readonly messages = input.required<Record<string, string>>();
  readonly formSubmitted = input(false);

  protected readonly message = computed(() => {
    const state = this.field()();
    const error = state.errors().at(0);

    return error && (state.touched() || this.formSubmitted()) ? this.messages()[error.kind] : null;
  });
}
