import { InjectionToken } from '@angular/core';

/** The settings of the installation, from public/client-config.js. */
export interface ClientConfig {
  readonly recaptchaSiteKey: string;
}

declare global {
  interface Window {
    hootdraftConfig?: ClientConfig;
  }
}

export const CLIENT_CONFIG = new InjectionToken<ClientConfig>('CLIENT_CONFIG', {
  providedIn: 'root',
  factory: () => window.hootdraftConfig ?? { recaptchaSiteKey: '' },
});
