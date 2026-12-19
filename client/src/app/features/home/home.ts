import type { OnInit } from '@angular/core';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SectionLoading } from '../../shared/loading/section-loading';
import { DraftTable } from './draft-table';
import { HomeStore } from './home.store';

@Component({
  selector: 'hd-home',
  imports: [DraftTable, SectionLoading],
  providers: [HomeStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
})
export default class Home implements OnInit {
  protected readonly store = inject(HomeStore);

  ngOnInit(): void {
    void this.store.load();
  }
}
