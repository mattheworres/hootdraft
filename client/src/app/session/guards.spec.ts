import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ToastStore } from '../shared/toast/toast.store';
import { anonymousGuard } from './guards';
import { RouteHistoryStore } from './route-history.store';
import { SessionStore } from './session.store';

@Component({ template: '' })
class Blank {}

async function setUp() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([
        { path: 'login', component: Blank, canActivate: [anonymousGuard] },
        { path: '**', component: Blank },
      ]),
    ],
  });
  TestBed.inject(RouteHistoryStore);
  const router = TestBed.inject(Router);
  await router.navigateByUrl('/draft/7');

  return {
    router,
    session: TestBed.inject(SessionStore),
    http: TestBed.inject(HttpTestingController),
    toasts: TestBed.inject(ToastStore),
  };
}

afterEach(() => sessionStorage.clear());

describe('anonymousGuard', () => {
  it('lets an anonymous viewer in', async () => {
    const { router } = await setUp();

    await router.navigateByUrl('/login');

    expect(router.url).toBe('/login');
  });

  it('tells a logged-in viewer so and sends them to the previous route (LOGIN-13)', async () => {
    const { router, session, http, toasts } = await setUp();
    const checked = session.checkSession();
    http.expectOne('api/me').flush({ name: 'Ann', is_admin: false });
    await checked;
    await router.navigateByUrl('/home');

    await router.navigateByUrl('/login');

    expect(router.url).toBe('/home');
    expect(toasts.toasts()).toEqual([
      expect.objectContaining({ title: 'Logged In', message: 'Already logged in as Ann.' }),
    ]);
  });
});
