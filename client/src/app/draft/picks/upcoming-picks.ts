import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Pick } from '../../domain/pick';
import { SectionError } from '../../shared/loading/section-error';
import { SectionLoading } from '../../shared/loading/section-loading';
import { PickDisplay } from './pick-display';
import type { PickNames } from './pick-display';

@Component({
  selector: 'hd-upcoming-picks',
  imports: [PickDisplay, SectionError, SectionLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="panel panel-primary panel-no-border" data-testid="upcoming-picks-panel">
      <div class="panel-heading">
        <h3 class="panel-title"><i class="fa fa-forward"></i>&nbsp;&nbsp; Upcoming Picks</h3>
      </div>
      <div class="panel-body pick-list-display future-picks">
        @if (failed()) {
          <hd-section-error section="upcoming picks" />
        } @else {
          <hd-section-loading [show]="picks() === null" />
        }
        @for (pick of picks(); track pick.id) {
          <div class="row"><hd-pick-display [pick]="pick" [names]="names()" /></div>
        }
        @if (picks()?.length === 0) {
          <div class="row text-center">
            <div class="col-xs-12">
              <h3>No more picks to make - is this real life?</h3>
              <h5>
                This is weird. Maybe try refreshing your browser? You shouldn't see this, partner.
              </h5>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class UpcomingPicks {
  /** Null while the Picks load */
  readonly picks = input.required<Pick[] | null>();
  readonly failed = input.required<boolean>();
  readonly names = input.required<PickNames>();
}
