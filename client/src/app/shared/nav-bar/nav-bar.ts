import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionStore } from '../../session/session.store';
import { Dropdown, DropdownItem, DropdownToggle } from '../dropdown/dropdown';

@Component({
  selector: 'hd-nav-bar',
  imports: [RouterLink, Dropdown, DropdownToggle, DropdownItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nav-bar.html',
})
export class NavBar {
  protected readonly session = inject(SessionStore);
  protected readonly collapsed = signal(true);

  protected toggleMenu(): void {
    this.collapsed.update((collapsed) => !collapsed);
  }

  /** Each link closes the phone-width menu (W-36 in docs/flow-inventory.md). */
  protected closeMenu(): void {
    this.collapsed.set(true);
  }

  protected inviteFriend(event: Event): void {
    event.preventDefault();
    this.closeMenu();
    // Phase 5 of AngularRewrite.md opens the "Invite New User" dialog here (rows INV-01 to INV-05)
  }

  protected logOut(): void {
    this.closeMenu();
    this.session.logOut();
  }
}
