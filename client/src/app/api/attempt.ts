import { HttpErrorResponse } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from './api-errors';

/** The answer to a request that the API can refuse: its value, or the text for the viewer. */
export type Attempt<T = void> = { ok: true; value: T } | { ok: false; message: string };

/** Sends the request. A refusal gives its message. Another error is a defect in the client, so it goes on. */
export async function attempt<T>(request: Observable<T>): Promise<Attempt<T>> {
  try {
    return { ok: true, value: await firstValueFrom(request) };
  } catch (error) {
    if (!(error instanceof HttpErrorResponse)) {
      throw error;
    }

    return { ok: false, message: apiErrorMessage(error) };
  }
}
