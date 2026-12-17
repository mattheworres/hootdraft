import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { attempt } from './attempt';

describe('attempt', () => {
  it('gives the value of a request that the API answered', async () => {
    expect(await attempt(of('answer'))).toEqual({ ok: true, value: 'answer' });
  });

  it('gives the reason of a request that the API refused', async () => {
    const refused = new HttpErrorResponse({ status: 400, error: { errors: ['Too short.'] } });

    expect(await attempt(throwError(() => refused))).toEqual({ ok: false, message: 'Too short.' });
  });

  it('lets any other error go on, because it is a defect in the client', async () => {
    await expect(attempt(throwError(() => new TypeError('broken')))).rejects.toThrow('broken');
  });
});
