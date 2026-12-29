import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { Draft, LeagueData } from '../../domain/draft';
import { CommishActionsPanel } from './commish-actions-panel';
import { DraftDetailsPanel } from './draft-details-panel';
import { DraftIndexStore } from './draft-index.store';
import { DraftOrderPanel } from './draft-order-panel';

@Component({
  selector: 'hd-setting-up-view',
  imports: [CommishActionsPanel, DraftDetailsPanel, DraftOrderPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './setting-up-view.html',
})
export class SettingUpView {
  protected readonly store = inject(DraftIndexStore);

  readonly draft = input.required<Draft>();
  readonly leagueData = input.required<LeagueData>();
}
