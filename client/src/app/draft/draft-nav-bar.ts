import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Draft } from '../domain/draft';
import { Dropdown, DropdownItem, DropdownToggle } from '../shared/dropdown/dropdown';
import { ConfirmService } from '../shared/modal/confirm-prompt';
import type { ConfirmOptions } from '../shared/modal/confirm-prompt';
import { phoneMenu } from '../shared/nav-bar/phone-menu';
import { DraftStore } from './draft.store';

interface NavLink {
  label: string;
  icon: string;
  route: string;
}

interface ToolboxEntry {
  label: string;
  icon: string;
  /** The route of the entry, for a link. Omitted for an entry that opens a confirm prompt. */
  route?: string;
  confirm?: ConfirmOptions;
}

/**
 * The navigation bar that each route with a Draft ID shares (route group 6A of docs/flow-inventory.md). It shows
 * the Draft name and, for a Draft that is not locked or Setting Up, its links and the Commissioner Toolbox. The
 * actions of the Toolbox are ticket 07b; here they only show.
 */
@Component({
  selector: 'hd-draft-nav-bar',
  imports: [RouterLink, Dropdown, DropdownToggle, DropdownItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './draft-nav-bar.html',
})
export class DraftNavBar {
  protected readonly store = inject(DraftStore);
  private readonly confirms = inject(ConfirmService);
  protected readonly menu = phoneMenu();

  /**
   * The Draft of the nav: its name and ID. The nav shows while the Draft is loaded or locked, and a locked Draft
   * shows its name only. A connection problem keeps the nav, as in the AngularJS client.
   */
  protected readonly identity = computed(() => {
    const status = this.store.status();

    return status === 'loaded' || status === 'locked' || status === 'connection-problem'
      ? (this.store.draft() ?? this.store.lockedDraft())
      : null;
  });

  /** The Draft whose links the nav shows: loaded, also before a connection problem, and never locked */
  protected readonly navDraft = computed(() => {
    const status = this.store.status();

    return status === 'loaded' || status === 'connection-problem' ? this.store.draft() : null;
  });

  /** The Draft, once it has Picks to link to */
  private readonly startedDraft = computed(() => {
    const draft = this.navDraft();

    return draft?.status === 'Setting Up' ? null : draft;
  });

  /** The links of a Draft that is not Setting Up, in the order of the AngularJS menu */
  protected readonly navLinks = computed<NavLink[]>(() => {
    const draft = this.startedDraft();

    if (!draft) {
      return [];
    }

    const base = `/draft/${draft.id}`;
    const links: NavLink[] = [{ label: 'Draft Board', icon: 'fa-table', route: `${base}/board` }];

    if (draft.usesDepthCharts) {
      links.push({ label: 'Depth Charts', icon: 'fa-th-list', route: `${base}/depth_chart` });
    }

    if (draft.status === 'Complete') {
      links.push({ label: 'Stats', icon: 'fa-bar-chart', route: `${base}/stats` });
    }

    return links;
  });

  /** The links of the Picks menu */
  protected readonly picksLinks = computed<NavLink[]>(() => {
    const draft = this.startedDraft();

    if (!draft) {
      return [];
    }

    const base = `/draft/${draft.id}`;

    return [
      { label: 'by Manager', icon: 'fa-users', route: `${base}/picks/manager` },
      { label: 'by Round', icon: 'fa-list-ol', route: `${base}/picks/round` },
      { label: 'Trades', icon: 'fa-exchange', route: `${base}/trades` },
      { label: 'Search', icon: 'fa-search', route: `${base}/search` },
    ];
  });

  protected readonly toolboxEntries = computed<ToolboxEntry[]>(() => {
    const draft = this.navDraft();

    return draft?.editableByViewer ? toolboxEntriesOf(draft) : [];
  });

  protected confirmEntry(event: Event, entry: ToolboxEntry): void {
    event.preventDefault();
    this.menu.close();

    if (entry.confirm) {
      // The action itself is ticket 07b; here the confirm prompt only shows
      void this.confirms.confirm(entry.confirm);
    }
  }
}

/** The Commissioner Toolbox entries of a Draft status, in the order of the AngularJS menu */
function toolboxEntriesOf(draft: Draft): ToolboxEntry[] {
  const base = `/commish/draft/${draft.id}`;
  const remove: ToolboxEntry = {
    label: 'Delete Draft',
    icon: 'fa-trash',
    confirm: {
      title: 'Delete the draft?',
      message: 'Are you sure you want to delete the draft? This action cannot be undone.',
      iconClass: 'fa-trash',
      confirmButtonText: 'Yes, Delete the draft',
    },
  };
  const timers: ToolboxEntry = {
    label: 'Setup Timers',
    icon: 'fa-clock-o',
    route: `${base}/timers`,
  };

  switch (draft.status) {
    case 'Setting Up':
      return [
        {
          label: 'Start Draft!',
          icon: 'fa-play',
          confirm: {
            title: 'Start draft?',
            message:
              "Cool, ready to start your draft? Just make sure all managers have been added and your league's details are correct - you can't change them once your draft has been started. Are you ready to get this show on the road?",
            iconClass: 'fa-play',
            confirmButtonText: "Yep! Let's do this!",
          },
        },
        timers,
        { label: 'Edit Draft', icon: 'fa-pencil-square-o', route: `${base}/edit` },
        remove,
      ];
    case 'In Progress':
      return [
        { label: 'Enter Picks', icon: 'fa-check-square-o', route: `${base}/picks/add` },
        { label: 'Edit a Pick', icon: 'fa-pencil', route: `${base}/picks/edit` },
        { label: 'Enter a Trade', icon: 'fa-exchange', route: `${base}/trades/add` },
        timers,
        {
          label: 'Reset Draft',
          icon: 'fa-warning',
          confirm: {
            title: 'Reset draft?',
            message:
              "Uh oh, something wrong? No problem, we can reset your draft. Fair warning though - any and all picks or trades you've made will be deleted forever. Are you sure?",
            iconClass: 'fa-exclamation-triangle',
            confirmButtonText: 'Yes, reset my draft',
          },
        },
        remove,
      ];
    case 'Complete':
      return [remove];
    default:
      return [];
  }
}
