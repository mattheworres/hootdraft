import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  model,
} from '@angular/core';
import { CLIENT_CONFIG } from '../client-config';
import { ToastStore } from '../toast/toast.store';
import type { Grecaptcha } from './recaptcha-api';
import { RecaptchaApi } from './recaptcha-api';

/** Google's "I'm not a robot" box. `response` is empty until the viewer passes the check. */
@Component({
  selector: 'hd-recaptcha',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: block' },
  template: '',
})
export class Recaptcha {
  readonly response = model('');

  private widget: { api: Grecaptcha; id: number } | null = null;

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const api = inject(RecaptchaApi);
    const { recaptchaSiteKey } = inject(CLIENT_CONFIG);
    const toasts = inject(ToastStore);
    let destroyed = false;
    inject(DestroyRef).onDestroy(() => (destroyed = true));

    const render = async (): Promise<void> => {
      const grecaptcha = await api.load();

      if (destroyed) {
        return;
      }

      const box = element.appendChild(element.ownerDocument.createElement('div'));
      const id = grecaptcha.render(box, {
        sitekey: recaptchaSiteKey,
        theme: 'light',
        callback: (response) => this.response.set(response),
        'expired-callback': () => this.response.set(''),
      });
      this.widget = { api: grecaptcha, id };
    };

    const sayItDidNotLoad = () =>
      toasts.error('Unable to load the reCAPTCHA. Reload the page to try again.');

    afterNextRender(() => void render().catch(sayItDidNotLoad));
  }

  /** The API accepts a response once, so a refused request needs a new check. */
  reset(): void {
    this.widget?.api.reset(this.widget.id);
    this.response.set('');
  }
}
