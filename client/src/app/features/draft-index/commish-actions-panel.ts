import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Draft } from '../../domain/draft';
import {
  DELETE_DRAFT_CONFIRM,
  RESET_DRAFT_CONFIRM,
  START_DRAFT_CONFIRM,
} from '../../draft/draft-confirms';
import { ConfirmService } from '../../shared/modal/confirm-prompt';
import type { ConfirmOptions } from '../../shared/modal/confirm-prompt';

/** "Commish Actions" of a Setting Up or In Progress Draft. The actions are ticket 07b; here the prompts only show. */
@Component({
  selector: 'hd-commish-actions-panel',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './commish-actions-panel.html',
})
export class CommishActionsPanel {
  private readonly confirms = inject(ConfirmService);

  readonly draft = input.required<Draft>();

  protected readonly start = START_DRAFT_CONFIRM;
  protected readonly reset = RESET_DRAFT_CONFIRM;
  protected readonly remove = DELETE_DRAFT_CONFIRM;

  protected ask(prompt: ConfirmOptions): void {
    void this.confirms.confirm(prompt);
  }
}
