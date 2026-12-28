import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionStore } from '../../session/session.store';
import { Dropdown, DropdownItem, DropdownToggle } from '../dropdown/dropdown';
import { ModalService } from '../modal/modal.service';
import { phoneMenu } from './phone-menu';

@Component({
  selector: 'hd-nav-bar',
  imports: [RouterLink, Dropdown, DropdownToggle, DropdownItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nav-bar.html',
})
export class NavBar {
  protected readonly session = inject(SessionStore);
  private readonly modals = inject(ModalService);
  protected readonly menu = phoneMenu();

  protected async inviteFriend(event: Event): Promise<void> {
    event.preventDefault();
    this.menu.close();
    // Loaded on demand: it brings the forms library, which the first screen may not need
    const { InviteUserDialog } = await import('../../features/invite/invite-user-dialog');
    this.modals.show(InviteUserDialog);
  }

  protected logOut(): void {
    this.menu.close();
    this.session.logOut();
  }
}
