import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { Draft, LeagueData } from '../../domain/draft';
import { PickDisplay } from '../../draft/picks/pick-display';
import { UpcomingPicks } from '../../draft/picks/upcoming-picks';
import { SectionError } from '../../shared/loading/section-error';
import { SectionLoading } from '../../shared/loading/section-loading';
import { CommishActionsPanel } from './commish-actions-panel';
import { DraftDetailsPanel } from './draft-details-panel';
import { DraftIndexStore } from './draft-index.store';

@Component({
  selector: 'hd-in-progress-view',
  imports: [
    CommishActionsPanel,
    DraftDetailsPanel,
    PickDisplay,
    SectionError,
    SectionLoading,
    UpcomingPicks,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './in-progress-view.html',
})
export class InProgressView {
  protected readonly store = inject(DraftIndexStore);

  readonly draft = input.required<Draft>();
  readonly leagueData = input.required<LeagueData>();
}
