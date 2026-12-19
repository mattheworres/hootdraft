import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { DraftStatus, League } from '../../domain/draft';
import { DraftLabel } from '../../shared/draft-label/draft-label';
import { CommissionerFilter } from './commissioner-filter';
import type { SortColumn } from './draft-list';
import { DEFAULT_SORT, statusLabelName, toRowView } from './draft-list';
import type { FilterChoice } from './draft-filter-dropdown';
import { DraftFilterDropdown } from './draft-filter-dropdown';
import { DraftPager } from './draft-pager';
import { NoDrafts } from './no-drafts';
import { HomeStore } from './home.store';
import { SortIcons } from './sort-icons';

const toLeagueChoice = (league: League): FilterChoice<League> => ({
  value: league,
  identifier: league,
  display: league,
});

const toStatusChoice = (status: DraftStatus, text: string): FilterChoice<DraftStatus> => ({
  value: status,
  identifier: statusLabelName(status),
  display: text,
});

@Component({
  selector: 'hd-draft-table',
  imports: [
    CommissionerFilter,
    DatePipe,
    DraftFilterDropdown,
    DraftLabel,
    DraftPager,
    RouterLink,
    NoDrafts,
    SortIcons,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './draft-table.html',
})
export class DraftTable {
  protected readonly store = inject(HomeStore);
  // The AngularJS markup has a no-break space and a space before the name, whether or not the padlock shows.
  // Angular drops a text node of only a no-break space, so the template interpolates it.
  protected readonly nameIndent = '\u00a0 ';
  protected readonly rows = computed(() => this.store.rows().map(toRowView));

  protected readonly leagueChoices = computed(() =>
    this.store.options().leagues.map(toLeagueChoice),
  );

  protected readonly statusChoices = computed(() =>
    this.store.options().statuses.map(({ status, text }) => toStatusChoice(status, text)),
  );

  protected readonly selectedLeague = computed(() => {
    const league = this.store.league();

    return league && toLeagueChoice(league);
  });

  // The text of the API, or the status itself when the options did not load
  protected readonly selectedStatus = computed(() => {
    const status = this.store.status();

    return (
      status &&
      (this.statusChoices().find((choice) => choice.value === status) ??
        toStatusChoice(status, status))
    );
  });

  protected sortClass(column: SortColumn): Record<string, boolean> {
    const { column: sortedColumn, descending } = this.store.sort() ?? DEFAULT_SORT;
    const sorted = sortedColumn === column;

    return { 'st-sort-ascent': sorted && !descending, 'st-sort-descent': sorted && descending };
  }
}
