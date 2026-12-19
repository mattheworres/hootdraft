import { ChangeDetectionStrategy, Component } from '@angular/core';

// The CSS of the header shows the icon that fits its sort
@Component({
  selector: 'hd-sort-icons',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <i class="fa fa-sort-desc"></i>
    <i class="fa fa-sort-asc"></i>
    <i class="fa fa-sort"></i>
  `,
})
export class SortIcons {}
