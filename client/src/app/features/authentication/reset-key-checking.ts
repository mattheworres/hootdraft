import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SectionLoading } from '../../shared/loading/section-loading';

@Component({
  selector: 'hd-reset-key-checking',
  imports: [SectionLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container-fluid">
      <hd-section-loading [show]="true" text="Checking your Reset Key, one sec..." />
    </div>
  `,
})
export class ResetKeyChecking {}
