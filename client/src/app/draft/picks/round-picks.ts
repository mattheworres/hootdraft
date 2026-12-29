import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Pick } from '../../domain/pick';
import { SectionError } from '../../shared/loading/section-error';
import { SectionLoading } from '../../shared/loading/section-loading';
import { PickDisplay } from './pick-display';
import type { PickNames } from './pick-display';
import { RoundPager } from './round-pager';

/** The Picks of one Round, with the pager that chooses the Round. The panel around it is the screen's. */
@Component({
  selector: 'hd-round-picks',
  imports: [PickDisplay, RoundPager, SectionError, SectionLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (failed()) {
      <hd-section-error section="round {{ round() }} picks" />
    }
    <hd-section-loading [show]="loading()" text="Loading the round, hold on." />
    <div class="row">
      <div class="col-xs-12">
        <hd-round-pager [round]="round()" [rounds]="rounds()" (chosen)="chosen.emit($event)" />
      </div>
    </div>
    @for (pick of picks(); track pick.id) {
      <div class="row"><hd-pick-display [pick]="pick" [names]="names()" /></div>
    }
  `,
})
export class RoundPicks {
  readonly round = input.required<number>();
  readonly rounds = input.required<number>();
  /** Null while the Picks load */
  readonly picks = input.required<Pick[] | null>();
  readonly failed = input.required<boolean>();
  readonly names = input.required<PickNames>();
  readonly chosen = output<number>();

  protected readonly loading = computed(() => this.picks() === null && !this.failed());
}
