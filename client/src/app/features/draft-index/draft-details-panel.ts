import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Draft, LeagueData } from '../../domain/draft';
import { DraftLabel, statusLabelName } from '../../shared/draft-label/draft-label';
import { formatDraftTime } from '../../shared/format/draft-time';

const optionalTime = (time: Date | null) => (time ? formatDraftTime(time) : '');

@Component({
  selector: 'hd-draft-details-panel',
  imports: [RouterLink, DraftLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './draft-details-panel.html',
})
export class DraftDetailsPanel {
  readonly draft = input.required<Draft>();
  readonly leagueData = input.required<LeagueData>();

  protected readonly statusIdentifier = computed(() => statusLabelName(this.draft().status));
  protected readonly started = computed(() => optionalTime(this.draft().startTime));
  protected readonly ended = computed(() => optionalTime(this.draft().endTime));
}
