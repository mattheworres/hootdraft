import { DOCUMENT, inject, Injectable } from '@angular/core';

/** The part of Google's `grecaptcha` (reCAPTCHA v2) that the client uses. */
export interface Grecaptcha {
  render(
    container: HTMLElement,
    parameters: {
      sitekey: string;
      theme: 'light';
      callback: (response: string) => void;
      'expired-callback': () => void;
    },
  ): number;
  reset(widgetId: number): void;
}

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
    hootdraftRecaptchaLoaded?: () => void;
  }
}

const SCRIPT_URL =
  'https://www.google.com/recaptcha/api.js?onload=hootdraftRecaptchaLoaded&render=explicit';

/** Adds Google's script to the page at the first need, so only the screens with a box load it. */
@Injectable({ providedIn: 'root' })
export class RecaptchaApi {
  private readonly document = inject(DOCUMENT);
  private loading: Promise<Grecaptcha> | null = null;

  load(): Promise<Grecaptcha> {
    this.loading ??= new Promise((resolve, reject) => {
      const script = this.document.createElement('script');
      window.hootdraftRecaptchaLoaded = () => resolve(window.grecaptcha!);
      script.src = SCRIPT_URL;
      script.async = true;
      script.onerror = () => {
        script.remove();
        this.loading = null;
        reject(new Error('The reCAPTCHA script did not load.'));
      };
      this.document.head.appendChild(script);
    });

    return this.loading;
  }
}
