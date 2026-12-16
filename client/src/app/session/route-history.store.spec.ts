import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes as appRoutes } from '../app.routes';
import { RouteHistoryStore } from './route-history.store';

@Component({ template: '' })
class Blank {}

// The URLs and the data of app.routes.ts, with blank screens
const routes = appRoutes.map(({ path, data }) => ({ path, data, component: Blank }));

function setUp() {
  TestBed.configureTestingModule({
    providers: [provideRouter(routes)],
  });

  return { history: TestBed.inject(RouteHistoryStore), router: TestBed.inject(Router) };
}

afterEach(() => sessionStorage.clear());

describe('RouteHistoryStore', () => {
  it('sends a viewer with no earlier screen to /home', () => {
    expect(setUp().history.previousUrl()).toBe('/home');
  });

  it('gives the last route, also after one screen only (W-06)', async () => {
    const { history, router } = setUp();

    await router.navigateByUrl('/draft/7/board');

    expect(history.previousUrl()).toBe('/draft/7/board');
  });

  it.each([
    '/login',
    '/register',
    '/lostPassword',
    '/resetPassword/a@example.com/key',
    '/verify/a@example.com/key',
    '/inviteSetup/a@example.com/key',
    '/profile',
  ])('skips %s, an auth route', async (authRoute) => {
    const { history, router } = setUp();
    await router.navigateByUrl('/draft/7');

    await router.navigateByUrl(authRoute);

    expect(history.previousUrl()).toBe('/draft/7');
  });

  it('keeps the previous route for the life of the tab, through a reload', async () => {
    await setUp().router.navigateByUrl('/draft/7');
    TestBed.resetTestingModule();

    expect(setUp().history.previousUrl()).toBe('/draft/7');
  });
});
