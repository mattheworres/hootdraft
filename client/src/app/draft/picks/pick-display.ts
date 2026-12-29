import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { NameMap } from '../../domain/draft';
import type { Pick } from '../../domain/pick';

/** The names of a League that a Selected Pick shows in full. */
export type PickNames = Record<'positions' | 'historicalTeams', NameMap>;

/** One Pick: its number and Round, and its player or, for an Unselected Pick, its Manager. */
@Component({
  selector: 'hd-pick-display',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pick-display.html',
})
export class PickDisplay {
  readonly pick = input.required<Pick>();
  readonly names = input.required<PickNames>();

  protected readonly team = computed(() => {
    const abbreviation = this.pick().player?.team ?? '';

    return this.names().historicalTeams[abbreviation] ?? '';
  });
  protected readonly position = computed(() => {
    const abbreviation = this.pick().player?.position ?? '';

    return this.names().positions[abbreviation] ?? '';
  });
}
