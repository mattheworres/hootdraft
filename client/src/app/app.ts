import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DraftNavBar } from './draft/draft-nav-bar';
import { DraftPasswordPrompt } from './draft/draft-password-prompt';
import { FooterBar } from './shared/footer-bar/footer-bar';
import { ModalHost } from './shared/modal/modal-host';
import { NavBar } from './shared/nav-bar/nav-bar';
import { Toasts } from './shared/toast/toasts';

/** The page around each screen, as in the AngularJS client's index.html. */
@Component({
  selector: 'hd-root',
  imports: [RouterOutlet, NavBar, DraftNavBar, DraftPasswordPrompt, FooterBar, Toasts, ModalHost],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The AngularJS page had these elements directly in <body>: this element must not change the layout
  host: { style: 'display: contents' },
  template: `
    <hd-nav-bar />
    <hd-draft-nav-bar />
    <hd-draft-password-prompt />
    <div id="page_body"><router-outlet /></div>
    <hd-footer-bar />
    <hd-toasts />
    <hd-modal-host />
  `,
})
export class App {}
