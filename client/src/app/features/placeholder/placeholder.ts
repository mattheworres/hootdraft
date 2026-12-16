import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The screen of a route that a later phase of AngularRewrite.md builds. */
@Component({
  selector: 'hd-placeholder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container">
      <h3>{{ screen() }}</h3>
      <p>This screen is not in the new client yet.</p>
    </div>
  `,
})
export default class Placeholder {
  /** The screen's name, from the route's data */
  readonly screen = input.required<string>();
}
