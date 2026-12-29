import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The error text of a panel whose data did not load. */
@Component({
  selector: 'hd-section-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="col-xs-12">
      <h3 class="text-danger"><i class="fa fa-exclamation-triangle"></i>&nbsp;&nbsp; Error</h3>
      <h5 class="text-danger">Unable to load {{ section() }}</h5>
    </div>
  `,
})
export class SectionError {
  readonly section = input.required<string>();
}
