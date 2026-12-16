import { Directive, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';

/** Marks a form group red once the viewer left its invalid field, as the AngularJS client's `show-errors`. */
@Directive({
  selector: '[hdShowErrors]',
  host: { '[class.has-error]': 'field()().touched() && field()().invalid()' },
})
export class ShowErrors {
  readonly field = input.required<FieldTree<string>>({ alias: 'hdShowErrors' });
}
