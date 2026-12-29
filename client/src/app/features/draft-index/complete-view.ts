import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { Draft, LeagueData } from '../../domain/draft';
import { RoundPicks } from '../../draft/picks/round-picks';
import { DonationMessage } from './donation-message';
import { DraftDetailsPanel } from './draft-details-panel';
import { DraftIndexStore } from './draft-index.store';

@Component({
  selector: 'hd-complete-view',
  imports: [DonationMessage, DraftDetailsPanel, RoundPicks],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './complete-view.html',
})
export class CompleteView {
  protected readonly store = inject(DraftIndexStore);

  readonly draft = input.required<Draft>();
  readonly leagueData = input.required<LeagueData>();
}
