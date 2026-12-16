import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

const BAD_REQUEST: number = HttpStatusCode.BadRequest;
const UNAUTHORIZED: number = HttpStatusCode.Unauthorized;

/** The text for the viewer when the API refuses a request or fails. The wording is the AngularJS client's. */
export function apiErrorMessage(response: HttpErrorResponse): string {
  if (response.status !== BAD_REQUEST) {
    return `Whoops! We hit a snag - looks like it's on our end (${response.status})`;
  }

  // A failed route check wraps its answer in a one-element array (W-04 in docs/flow-inventory.md)
  const body: unknown = Array.isArray(response.error) ? response.error[0] : response.error;
  const errors = (body as { errors?: unknown } | null)?.errors;

  return Array.isArray(errors) ? errors.join('\n') : 'Unknown 400 error';
}

/** The API answered 401: nobody is logged in, or the login session ended. */
export function isUnauthorized(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === UNAUTHORIZED;
}
