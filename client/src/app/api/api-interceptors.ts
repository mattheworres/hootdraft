import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { SessionStore } from '../session/session.store';
import { isUnauthorized } from './api-errors';
import { DRAFT_PASSWORD_HEADER, DraftPasswordStorage } from './draft-password';
import { API_BASE } from './hootdraft-api';

// A 401 from these answers the question asked (a wrong password, nobody logged in). It is not an ended session.
const SESSION_PROBES = [`${API_BASE}login`, `${API_BASE}me`];

/**
 * The API refuses a request that can change state without this header: only a script of the same origin can set it,
 * which keeps forged cross-site requests out (CsrfHeaderListener). The Draft Password header opens a Draft that has
 * one.
 */
const apiHeaders: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_BASE)) {
    return next(request);
  }

  const draftPassword = inject(DraftPasswordStorage).password();
  const setHeaders: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };

  if (draftPassword) {
    setHeaders[DRAFT_PASSWORD_HEADER] = draftPassword;
  }

  return next(request.clone({ setHeaders }));
};

/** The login is a session cookie that can end without the tab knowing. Each API call then gets 401. */
const sessionExpiry: HttpInterceptorFn = (request, next) => {
  const session = inject(SessionStore);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (isUnauthorized(error) && !SESSION_PROBES.includes(request.url)) {
        session.sessionEnded();
      }

      return throwError(() => error);
    }),
  );
};

export const apiInterceptors: HttpInterceptorFn[] = [apiHeaders, sessionExpiry];
