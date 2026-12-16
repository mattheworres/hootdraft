import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The loading indicator of a screen or a panel while its data loads. */
@Component({
  selector: 'hd-section-loading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (show()) {
      <div class="col-xs-12 section-loading">
        <h3 class="text-loading text-center">
          <i class="fa fa-spinner fa-spin"></i>&nbsp;&nbsp;
          <span>{{ text() || 'Loading...' }}</span>
        </h3>
      </div>
    }
  `,
})
export class SectionLoading {
  readonly show = input.required<boolean>();
  readonly text = input('');
}
