import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { DraftLabelKind } from '../../shared/draft-label/draft-label';
import { DraftLabel, legacyKindName } from '../../shared/draft-label/draft-label';
import { Dropdown, DropdownItem, DropdownToggle } from '../../shared/dropdown/dropdown';

export interface FilterChoice<Value extends string> {
  value: Value;
  identifier: string;
  display: string;
}

/** A button that opens a list of labels. The last entry, "remove", takes the filter off. */
@Component({
  selector: 'hd-draft-filter-dropdown',
  imports: [DraftLabel, Dropdown, DropdownToggle, DropdownItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="btn-group dropdown label-select-distinct-filter"
      [attr.data-testid]="testId()"
      hdDropdown
    >
      <button type="button" class="form-control dropdown-toggle" hdDropdownToggle>
        @if (selected(); as choice) {
          <hd-draft-label
            [kind]="kind()"
            [identifier]="choice.identifier"
            [display]="choice.display"
          />
        } @else {
          Filter
        }
      </button>
      <ul class="dropdown-menu">
        @for (choice of choices(); track choice.value) {
          <a href="" hdDropdownItem (click)="choose($event, choice.value)">
            <hd-draft-label
              [kind]="kind()"
              [identifier]="choice.identifier"
              [display]="choice.display"
            />
          </a>
        }
        @if (choices().length > 0) {
          <a href="" hdDropdownItem (click)="choose($event, null)">
            <hd-draft-label [kind]="kind()" identifier="remove" display="remove" />
          </a>
        }
      </ul>
    </div>
  `,
})
export class DraftFilterDropdown<Value extends string> {
  readonly kind = input.required<DraftLabelKind>();
  readonly choices = input.required<FilterChoice<Value>[]>();
  readonly selected = input.required<FilterChoice<Value> | null>();
  readonly chosen = output<Value | null>();

  protected readonly testId = computed(() => `${legacyKindName(this.kind())}-filter`);

  protected choose(event: Event, value: Value | null): void {
    event.preventDefault();
    this.chosen.emit(value);
  }
}
