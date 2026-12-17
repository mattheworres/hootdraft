import { provideHttpClient, withInterceptors } from '@angular/common/http';
import type { ApplicationConfig } from '@angular/core';
import {
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { apiInterceptors } from './api/api-interceptors';
import { routes } from './app.routes';
import { RouteHistoryStore } from './session/route-history.store';
import { SessionStore } from './session/session.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors(apiInterceptors)),
    // The login is a session cookie that JavaScript cannot read, so ask the API once at start whom it belongs to.
    // The routes that depend on the answer wait for it (session/guards.ts); the others show at once.
    provideAppInitializer(() => {
      inject(RouteHistoryStore);
      void inject(SessionStore).checkSession();
    }),
  ],
};
