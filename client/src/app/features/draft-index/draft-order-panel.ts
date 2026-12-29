import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Draft } from '../../domain/draft';
import type { Manager } from '../../domain/pick';
import { ordinal } from '../../shared/format/ordinal';

/**
 * The "Draft Order" panel. An editor gets the display of the Manager editor: adding, reordering, editing, and
 * deleting are ticket 07b.
 */
@Component({
  selector: 'hd-draft-order-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './draft-order-panel.html',
})
export class DraftOrderPanel {
  readonly draft = input.required<Draft>();
  /** Null while the Managers load */
  readonly managers = input.required<Manager[] | null>();

  protected readonly ordinal = ordinal;
}
