import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { hideDonationMessage, showsDonationMessage } from './donation-message-storage';

/** The thank-you message of a Complete Draft, which the viewer can hide for 14 days (INDEX-07). */
@Component({
  selector: 'hd-donation-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (shown()) {
      <div class="row">
        <div
          class="col-xs-12 col-md-10 col-md-offset-1 alert alert-success"
          data-testid="donation-message"
        >
          <strong><i class="fa fa-thumbs-up"></i>&nbsp;&nbsp;Thanks for using Hoot Draft!</strong>
          &nbsp; If you enjoyed using this draft software and wish to say thanks,
          <strong
            ><a
              href="https://www.paypal.com/cgi-bin/webscr?cmd=_s-xclick&hosted_button_id=U6AZ6QENWDWPE"
              target="_blank"
              class="alert-link"
              >please consider donating any amount you feel like</a
            ></strong
          >. This software is free because I enjoy making it, and I don't expect anything back, but
          I use my own personal time and resources to maintain it. So if you choose to donate:
          <strong>Thank you!</strong> If you don't, that's OK too, I promise!
          <i class="fa fa-smile-o"></i> -
          <strong
            ><a href="https://twitter.com/mattheworres" class="alert-link"
              >&#64;mattheworres</a
            ></strong
          >
          <br /><br />

          <button
            type="button"
            class="hide-message"
            data-testid="hide-donation-message"
            (click)="hide()"
          >
            Hide this message
          </button>
        </div>
      </div>
    }
  `,
})
export class DonationMessage {
  protected readonly shown = signal(showsDonationMessage());

  protected hide(): void {
    hideDonationMessage();
    this.shown.set(false);
  }
}
