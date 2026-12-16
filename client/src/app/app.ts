import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterBar } from './shared/footer-bar/footer-bar';
import { ModalHost } from './shared/modal/modal-host';
import { NavBar } from './shared/nav-bar/nav-bar';
import { Toasts } from './shared/toast/toasts';

/** The page around each screen, as in the AngularJS client's index.html. */
@Component({
  selector: 'hd-root',
  imports: [RouterOutlet, NavBar, FooterBar, Toasts, ModalHost],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The AngularJS page had these elements directly in <body>: this element must not change the layout
  host: { style: 'display: contents' },
  template: `
    <hd-nav-bar />
    <div id="page_body"><router-outlet /></div>
    <hd-footer-bar />
    <hd-toasts />
    <hd-modal-host />
  `,
})
export class App {}
