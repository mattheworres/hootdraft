import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from './api-errors';

describe('apiErrorMessage', () => {
  it('reads the messages of a refused save from the array that wraps them (W-04)', () => {
    // A failed route check answers like this, for example a Commissioner on the Draft of another user
    const refused = new HttpErrorResponse({
      status: 400,
      error: [{ success: false, errors: ['You do not have permission to edit this draft.'] }],
    });

    expect(apiErrorMessage(refused)).toBe('You do not have permission to edit this draft.');
  });

  it('gives the status of an answer that is not a refused save', () => {
    const failed = new HttpErrorResponse({
      status: 500,
      error: { error: 'An unexpected error occurred.' },
    });

    expect(apiErrorMessage(failed)).toBe(
      "Whoops! We hit a snag - looks like it's on our end (500)",
    );
  });

  it('says so when a refused save names no reason', () => {
    expect(apiErrorMessage(new HttpErrorResponse({ status: 400, error: null }))).toBe(
      'Unknown 400 error',
    );
  });

  it('puts each message on its own line', () => {
    const refused = new HttpErrorResponse({
      status: 400,
      error: { success: false, errors: ['Name is taken.', 'Rounds is missing.'] },
    });

    expect(apiErrorMessage(refused)).toBe('Name is taken.\nRounds is missing.');
  });
});
