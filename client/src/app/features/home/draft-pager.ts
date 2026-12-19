import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DISPLAYED_PAGES } from './draft-list';

@Component({
  selector: 'hd-draft-pager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pageCount() >= 2) {
      <div class="pagination">
        <ul class="pagination">
          @if (pageCount() > displayedPages) {
            <li class="first">
              <a tabindex="0" (click)="go(1)" (keydown.enter)="go(1)" aria-label="First">
                <span aria-hidden="true">First</span>
              </a>
            </li>
          }
          <li class="previous">
            <a
              tabindex="0"
              (click)="go(page() - 1)"
              (keydown.enter)="go(page() - 1)"
              aria-label="Previous"
            >
              <span aria-hidden="true">&larr;</span>
            </a>
          </li>
          @for (number of numbers(); track number) {
            <li [class.active]="number === page()">
              <a tabindex="0" (click)="go(number)" (keydown.enter)="go(number)">{{ number }}</a>
            </li>
          }
          <li class="next">
            <a
              tabindex="0"
              (click)="go(page() + 1)"
              (keydown.enter)="go(page() + 1)"
              aria-label="Next"
            >
              <span aria-hidden="true">&rarr;</span>
            </a>
          </li>
          @if (pageCount() > displayedPages) {
            <li class="last">
              <a
                tabindex="0"
                (click)="go(pageCount())"
                (keydown.enter)="go(pageCount())"
                aria-label="Last"
              >
                <span aria-hidden="true">Last</span>
              </a>
            </li>
          }
        </ul>
      </div>
    }
  `,
})
export class DraftPager {
  readonly page = input.required<number>();
  readonly pageCount = input.required<number>();
  readonly numbers = input.required<number[]>();
  readonly selected = output<number>();

  protected readonly displayedPages = DISPLAYED_PAGES;

  protected go(page: number): void {
    this.selected.emit(page);
  }
}
