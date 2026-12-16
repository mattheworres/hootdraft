import { ChangeDetectionStrategy, Component, inject, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionStore } from '../../session/session.store';
import { CurrentUrl } from '../current-url';
import { Dropdown, DropdownItem, DropdownToggle } from '../dropdown/dropdown';
import { ModalService } from '../modal/modal.service';

@Component({
  selector: 'hd-nav-bar',
  imports: [RouterLink, Dropdown, DropdownToggle, DropdownItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nav-bar.html',
})
export class NavBar {
  protected readonly session = inject(SessionStore);
  private readonly modals = inject(ModalService);
  private readonly currentUrl = inject(CurrentUrl);
  /** Each route change closes the phone-width menu (W-36 in docs/flow-inventory.md). */
  protected readonly collapsed = linkedSignal({
    source: this.currentUrl.url,
    computation: () => true,
  });

  protected toggleMenu(): void {
    this.collapsed.update((collapsed) => !collapsed);
  }

  /** For a link to the route that shows, which changes nothing. */
  protected closeMenu(): void {
    this.collapsed.set(true);
  }

  protected async inviteFriend(event: Event): Promise<void> {
    event.preventDefault();
    this.closeMenu();
    // Loaded on demand: it brings the forms library, which the first screen may not need
    const { InviteUserDialog } = await import('../../features/invite/invite-user-dialog');
    this.modals.show(InviteUserDialog);
  }

  protected logOut(): void {
    this.closeMenu();
    this.session.logOut();
  }
}
