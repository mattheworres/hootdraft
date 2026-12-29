import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Previous and Next Round, as the AngularJS client's uib-pager. */
@Component({
  selector: 'hd-round-pager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="pager round-pager">
      <li class="previous" [class.disabled]="round() <= 1">
        <a href="#" (click)="go($event, round() - 1)">&laquo; Previous</a>
      </li>
      <li class="next" [class.disabled]="round() >= rounds()">
        <a href="#" (click)="go($event, round() + 1)">Next &raquo;</a>
      </li>
    </ul>
  `,
})
export class RoundPager {
  readonly round = input.required<number>();
  readonly rounds = input.required<number>();
  readonly chosen = output<number>();

  protected go(event: Event, round: number): void {
    event.preventDefault();

    if (round >= 1 && round <= this.rounds()) {
      this.chosen.emit(round);
    }
  }
}
