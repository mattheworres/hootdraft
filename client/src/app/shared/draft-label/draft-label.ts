import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { DraftStatus } from '../../domain/draft';

export type DraftLabelKind = 'league' | 'status';

// The AngularJS styles and test IDs still call a League a sport
export const legacyKindName = (kind: DraftLabelKind) => (kind === 'league' ? 'sport' : 'status');

/** The CSS name of a Draft status in styles/drafts.less. It is the status as the API stores it. */
export const statusLabelName = (status: DraftStatus): string =>
  ({ 'Setting Up': 'undrafted', 'In Progress': 'in_progress', Complete: 'complete' })[status];

/** The colored label of a League or of a Draft status. `identifier` picks the color. */
@Component({
  selector: 'hd-draft-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'draft-' + cssKind() + ' label label-' + identifier()">{{
    display()
  }}</span>`,
})
export class DraftLabel {
  readonly kind = input.required<DraftLabelKind>();
  readonly identifier = input.required<string>();
  readonly display = input.required<string>();

  protected readonly cssKind = computed(() => legacyKindName(this.kind()));
}
