import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { apiInterceptors } from './api-interceptors';
import { DraftPasswordStorage } from './draft-password';

function setUp() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors(apiInterceptors)),
      provideHttpClientTesting(),
      provideRouter([]),
    ],
  });

  return { http: TestBed.inject(HttpClient), backend: TestBed.inject(HttpTestingController) };
}

afterEach(() => sessionStorage.clear());

describe('the API headers', () => {
  it('marks each API request as sent by a script, which the API requires of a change', () => {
    const { http, backend } = setUp();

    http.put('api/commish/profile', {}).subscribe();

    expect(backend.expectOne('api/commish/profile').request.headers.get('X-Requested-With')).toBe(
      'XMLHttpRequest',
    );
  });

  it('sends the Draft Password that the viewer entered', () => {
    const { http, backend } = setUp();
    TestBed.inject(DraftPasswordStorage).set('owls');

    http.get('api/draft/7').subscribe();

    expect(backend.expectOne('api/draft/7').request.headers.get('X-PhpDraft-DraftPassword')).toBe(
      'owls',
    );
  });

  it('sends no Draft Password before the viewer enters one', () => {
    const { http, backend } = setUp();

    http.get('api/draft/7').subscribe();

    expect(backend.expectOne('api/draft/7').request.headers.has('X-PhpDraft-DraftPassword')).toBe(
      false,
    );
  });

  it('adds neither header to a request that does not go to the API', () => {
    const { http, backend } = setUp();
    TestBed.inject(DraftPasswordStorage).set('owls');

    http.get('https://www.google.com/recaptcha/api.js').subscribe();

    expect(
      backend.expectOne('https://www.google.com/recaptcha/api.js').request.headers.keys(),
    ).toEqual([]);
  });
});
