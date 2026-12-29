import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DraftState } from '../../draft/draft-state';
import { DraftStore } from '../../draft/draft.store';
import { CompleteView } from './complete-view';
import { DraftIndexStore } from './draft-index.store';
import { InProgressView } from './in-progress-view';
import { SettingUpView } from './setting-up-view';

/** The Draft index (route group 6B of docs/flow-inventory.md), with one view for each Draft status. */
@Component({
  selector: 'hd-draft-index',
  imports: [CompleteView, DraftState, InProgressView, SettingUpView],
  providers: [DraftIndexStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './draft-index.html',
})
export default class DraftIndex {
  protected readonly draftStore = inject(DraftStore);
  /** The Draft and the names of its League, once both show */
  protected readonly view = computed(() => {
    const draft = this.draftStore.draft();
    const leagueData = this.draftStore.leagueData();

    return this.draftStore.status() === 'loaded' && draft && leagueData
      ? { draft, leagueData }
      : null;
  });
}
