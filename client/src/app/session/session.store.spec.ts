import { provideHttpClient, withInterceptors } from '@angular/common/http';
import type { TestRequest } from '@angular/common/http/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { provideRouter, Router } from '@angular/router';
import { apiInterceptors } from '../api/api-interceptors';
import { HootDraftApi } from '../api/hootdraft-api';
import { ToastStore } from '../shared/toast/toast.store';
import { SessionStore } from './session.store';

@Component({ template: '' })
class Blank {}

function setUp() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors(apiInterceptors)),
      provideHttpClientTesting(),
      provideRouter([
        { path: 'login', component: Blank },
        { path: 'home', component: Blank },
        { path: 'profile', component: Blank, data: { requiresLogin: true } },
      ]),
    ],
  });

  return {
    session: TestBed.inject(SessionStore),
    http: TestBed.inject(HttpTestingController),
    toasts: TestBed.inject(ToastStore),
    router: TestBed.inject(Router),
  };
}

function refuse(request: TestRequest, message: string) {
  request.flush({ success: false, errors: [message] }, { status: 400, statusText: 'Bad Request' });
}

const unauthorized = { status: 401, statusText: 'Unauthorized' };
const ann = { success: true, errors: [], name: 'Ann', is_admin: false, roles: ['ROLE_COMMISH'] };

const EXPIRED = 'Your login has expired. You must log back in if you wish to continue.';

/** A tab that had a login session, then reloads: a new client with the same sessionStorage. */
async function reloadedLoggedInTab() {
  const before = setUp();
  const checked = before.session.checkSession();
  before.http.expectOne('api/me').flush(ann);
  await checked;
  TestBed.resetTestingModule();

  return setUp();
}

type Tab = Awaited<ReturnType<typeof reloadedLoggedInTab>>;

/** The check on start finds the session gone: NAV-07 and NAV-11. */
async function sessionEndsOnStart({ session, http }: Tab) {
  const checked = session.checkSession();
  http.expectOne('api/me').flush({ success: false, error: 'Unauthorized' }, unauthorized);
  await checked;
}

/** Another request finds the session gone, for example after an Admin disabled the user: NAV-06. */
async function sessionEndsOnRequest({ http }: Tab) {
  const profile = firstValueFrom(TestBed.inject(HootDraftApi).profile()).catch(() => 'refused');
  http
    .expectOne('api/commish/profile')
    .flush({ success: false, error: 'Unauthorized' }, unauthorized);

  expect(await profile).toBe('refused');
}

afterEach(() => sessionStorage.clear());

describe('SessionStore', () => {
  it('asks /me on start and picks up the user of the session cookie', async () => {
    const { session, http } = setUp();

    const checked = session.checkSession();
    http.expectOne('api/me').flush(ann);
    await checked;

    expect(session.user()).toEqual({ name: 'Ann', isAdmin: false });
    expect(session.loggedIn()).toBe(true);
  });

  it('treats a 401 from /me as nobody logged in, without a toast', async () => {
    const { session, http, toasts } = setUp();

    const checked = session.checkSession();
    http.expectOne('api/me').flush({ success: false, error: 'Unauthorized' }, unauthorized);
    await checked;

    expect(session.loggedIn()).toBe(false);
    expect(toasts.toasts()).toEqual([]);
  });

  it('lets a guard wait until the check on start has an answer', async () => {
    const { session, http } = setUp();
    let answered = false;

    void session.checkSession();
    const waiting = session.sessionChecked().then(() => (answered = true));
    await Promise.resolve();
    expect(answered).toBe(false);

    http.expectOne('api/me').flush(ann);
    await waiting;
    expect(answered).toBe(true);
  });

  describe('when /me does not answer within 10 seconds', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('stops waiting, cancels the request, and treats a new tab as anonymous', async () => {
      const { session, http } = setUp();
      let answered = false;

      void session.checkSession();
      const waiting = session.sessionChecked().then(() => (answered = true));
      const request = http.expectOne('api/me');

      await vi.advanceTimersByTimeAsync(9_999);
      expect(answered).toBe(false);

      await vi.advanceTimersByTimeAsync(1);
      await waiting;
      expect(request.cancelled).toBe(true);
      expect(session.loggedIn()).toBe(false);
    });

    it('keeps the user of a reloaded tab', async () => {
      const tab = await reloadedLoggedInTab();

      const checked = tab.session.checkSession();
      tab.http.expectOne('api/me');
      await vi.advanceTimersByTimeAsync(10_000);
      await checked;

      expect(tab.session.user()).toEqual({ name: 'Ann', isAdmin: false });
    });
  });

  it('shows the user of a reloaded tab before /me answers', async () => {
    const { session } = await reloadedLoggedInTab();

    expect(session.user()).toEqual({ name: 'Ann', isAdmin: false });
  });

  describe.each([
    ['the check on start', sessionEndsOnStart],
    ['another request', sessionEndsOnRequest],
  ])('when %s finds that the session ended', (_name, endSession) => {
    it('says so and goes to /login from /profile, a screen that needs a login (NAV-06, NAV-11)', async () => {
      const tab = await reloadedLoggedInTab();
      await tab.router.navigateByUrl('/profile');

      await endSession(tab);

      expect(tab.session.loggedIn()).toBe(false);
      expect(tab.toasts.toasts()).toEqual([
        expect.objectContaining({ type: 'info', message: EXPIRED }),
      ]);
      await vi.waitFor(() => expect(tab.router.url).toBe('/login'));
    });

    it('says so and stays on /home, a public screen (NAV-07, W-48)', async () => {
      const tab = await reloadedLoggedInTab();
      await tab.router.navigateByUrl('/home');

      await endSession(tab);

      expect(tab.session.loggedIn()).toBe(false);
      expect(tab.toasts.toasts()).toEqual([
        expect.objectContaining({ type: 'info', message: EXPIRED }),
      ]);
      expect(tab.router.url).toBe('/home');
    });
  });

  it('logs in with an email and a password', async () => {
    const { session, http } = setUp();

    const loggingIn = session.logIn({ email: 'ann@example.com', password: 'a-password' });
    const request = http.expectOne('api/login');
    expect(request.request.body).toEqual({ _email: 'ann@example.com', _password: 'a-password' });
    request.flush({ success: true, errors: [], name: 'Ann', is_admin: true });

    expect(await loggingIn).toEqual({ ok: true, value: { name: 'Ann', isAdmin: true } });
    expect(session.user()).toEqual({ name: 'Ann', isAdmin: true });
  });

  it('gives the reason of a refused login and stays logged out', async () => {
    const { session, http } = setUp();

    const loggingIn = session.logIn({ email: 'ann@example.com', password: 'wrong-password' });
    refuse(http.expectOne('api/login'), 'Invalid credentials.');

    expect(await loggingIn).toEqual({ ok: false, message: 'Invalid credentials.' });
    expect(session.loggedIn()).toBe(false);
  });

  it('logs out: ends the session on the server, says so, and goes to /home (NAV-04)', async () => {
    const { session, http, toasts, router } = await reloadedLoggedInTab();

    session.logOut();
    http
      .expectOne({ method: 'POST', url: 'api/logout' })
      .flush(null, { status: 500, statusText: 'Server Error' });

    expect(session.loggedIn()).toBe(false);
    expect(toasts.toasts()).toEqual([
      expect.objectContaining({ type: 'info', message: 'Logged Out' }),
    ]);
    expect(toasts.toasts()[0].title).toBeUndefined();
    await vi.waitFor(() => expect(router.url).toBe('/home'));

    TestBed.resetTestingModule();
    expect(setUp().session.loggedIn()).toBe(false);
  });

  it('does not take a 401 from the login itself as an ended session', async () => {
    const { session, http, toasts } = await reloadedLoggedInTab();

    const loggingIn = session.logIn({ email: 'ann@example.com', password: 'a-password' });
    http
      .expectOne('api/login')
      .flush({ success: false, errors: ['Invalid credentials.'] }, unauthorized);
    await loggingIn;

    expect(toasts.toasts()).toEqual([]);
  });

  it('invites a new user (INV-02)', async () => {
    const { session, http } = setUp();
    const invitation = { email: 'bo@example.com', name: 'Bo', message: 'Join us' };

    const inviting = session.invite(invitation);
    const request = http.expectOne('api/commish/user/invite');
    expect(request.request.body).toEqual(invitation);
    request.flush({ success: true, errors: [] });

    expect(await inviting).toEqual({ ok: true, value: undefined });
  });

  it('gives the reason of a refused invitation (INV-04)', async () => {
    const { session, http } = setUp();

    const inviting = session.invite({ email: 'ann@example.com', name: 'Bo', message: '' });
    refuse(http.expectOne('api/commish/user/invite'), 'Email already registered.');

    expect(await inviting).toEqual({ ok: false, message: 'Email already registered.' });
  });

  describe('register', () => {
    const account = { email: 'bo@example.com', name: 'Bo', password: 'a-password', recaptcha: 'r' };

    it('registers an account without logging in (REG-02)', async () => {
      const { session, http } = setUp();

      const registering = session.register(account);
      const request = http.expectOne('api/register');
      expect(request.request.body).toEqual({
        _email: 'bo@example.com',
        _name: 'Bo',
        _password: 'a-password',
        _confirmPassword: 'a-password',
        _recaptcha: 'r',
      });
      request.flush({ success: true, errors: [] });

      expect(await registering).toEqual({ ok: true, value: undefined });
      expect(session.loggedIn()).toBe(false);
    });

    it('gives the reason of a refused registration (REG-07)', async () => {
      const { session, http } = setUp();

      const registering = session.register(account);
      refuse(http.expectOne('api/register'), 'Name already taken.');

      expect(await registering).toEqual({ ok: false, message: 'Name already taken.' });
    });
  });

  describe('submitEmailVerificationKey', () => {
    const link = { email: 'ann@example.com', key: 'the-key' };

    it('gives the user of the new session, who is logged in once it starts (VERIFY-01)', async () => {
      const { session, http } = setUp();

      const submitting = session.submitEmailVerificationKey(link);
      const request = http.expectOne('api/emailVerification');
      expect(request.request.body).toEqual({
        _email: 'ann@example.com',
        _emailVerificationKey: 'the-key',
      });
      request.flush({ success: true, errors: [], name: 'Ann', is_admin: false });
      const result = await submitting;

      expect(result).toEqual({ ok: true, value: { name: 'Ann', isAdmin: false } });
      expect(session.loggedIn()).toBe(false);

      session.startSession({ name: 'Ann', isAdmin: false });
      expect(session.user()).toEqual({ name: 'Ann', isAdmin: false });
    });

    it('gives the reason of a refused Email Verification Key (VERIFY-02)', async () => {
      const { session, http } = setUp();

      const submitting = session.submitEmailVerificationKey(link);
      refuse(http.expectOne('api/emailVerification'), 'Invalid link.');

      expect(await submitting).toEqual({ ok: false, message: 'Invalid link.' });
    });
  });

  describe('requestPasswordReset', () => {
    const request = { email: 'ann@example.com', recaptcha: 'r' };

    it('asks for the Reset Key email without logging in (LOST-02)', async () => {
      const { session, http } = setUp();

      const requesting = session.requestPasswordReset(request);
      const sent = http.expectOne('api/lostPassword');
      expect(sent.request.body).toEqual({ _email: 'ann@example.com', _recaptcha: 'r' });
      sent.flush({ success: true, errors: [] });

      expect(await requesting).toEqual({ ok: true, value: undefined });
      expect(session.loggedIn()).toBe(false);
    });

    it('gives the reason of a refused request', async () => {
      const { session, http } = setUp();

      const requesting = session.requestPasswordReset(request);
      refuse(http.expectOne('api/lostPassword'), 'The reCAPTCHA failed.');

      expect(await requesting).toEqual({ ok: false, message: 'The reCAPTCHA failed.' });
    });
  });

  describe('checkResetKey', () => {
    const link = { email: 'ann@example.com', key: 'the-key' };

    it('accepts a valid Reset Key (RESET-01)', async () => {
      const { session, http } = setUp();

      const checking = session.checkResetKey(link);
      const sent = http.expectOne(
        (req) => req.url === 'api/checkResetKey' && req.params.get('_email') === link.email,
      );
      expect(sent.request.params.get('_resetKey')).toBe('the-key');
      sent.flush({ success: true, errors: [] });

      expect(await checking).toEqual({ ok: true, value: undefined });
    });

    it('refuses a wrong or used Reset Key (RESET-03)', async () => {
      const { session, http } = setUp();

      const checking = session.checkResetKey(link);
      refuse(
        http.expectOne((req) => req.url === 'api/checkResetKey'),
        'Invalid Reset Key.',
      );

      expect(await checking).toEqual({ ok: false, message: 'Invalid Reset Key.' });
    });
  });

  describe('setPassword', () => {
    const link = { email: 'ann@example.com', key: 'the-key' };

    it('sets the password and logs the user in (RESET-02)', async () => {
      const { session, http } = setUp();

      const resetting = session.setPassword(link, 'new-password');
      const sent = http.expectOne('api/resetPassword');
      expect(sent.request.body).toEqual({
        _email: 'ann@example.com',
        _resetKey: 'the-key',
        _password: 'new-password',
        _confirmPassword: 'new-password',
      });
      sent.flush({ success: true, errors: [], name: 'Ann', is_admin: false });

      expect(await resetting).toEqual({ ok: true, value: { name: 'Ann', isAdmin: false } });
      expect(session.user()).toEqual({ name: 'Ann', isAdmin: false });
    });

    it('stays logged out when the API refuses the password (RESET-05)', async () => {
      const { session, http } = setUp();

      const resetting = session.setPassword(link, 'new-password');
      refuse(http.expectOne('api/resetPassword'), 'Password too weak.');

      expect(await resetting).toEqual({ ok: false, message: 'Password too weak.' });
      expect(session.loggedIn()).toBe(false);
    });
  });

  describe('profile', () => {
    const change = {
      email: 'ann@example.com',
      name: 'Ann B',
      password: 'old-password',
      newPassword: '',
    };

    async function loggedInTab() {
      const tab = await reloadedLoggedInTab();
      tab.session.startSession({ name: 'Ann', isAdmin: false });

      return tab;
    }

    it('loads the profile of the logged-in user (PROFILE-01)', async () => {
      const { session, http } = setUp();

      const loading = session.loadProfile();
      http.expectOne('api/commish/profile').flush({ id: 7, email: 'ann@example.com', name: 'Ann' });

      expect(await loading).toEqual({
        ok: true,
        value: { id: 7, email: 'ann@example.com', name: 'Ann' },
      });
    });

    it('gives the reason of a refused profile request (PROFILE-08)', async () => {
      const { session, http } = setUp();

      const loading = session.loadProfile();
      refuse(http.expectOne('api/commish/profile'), 'No profile.');

      expect(await loading).toEqual({ ok: false, message: 'No profile.' });
    });

    it('updates the name and shows it in the navigation (PROFILE-02)', async () => {
      const { session, http } = await loggedInTab();

      const updating = session.updateProfile(change);
      const request = http.expectOne({ method: 'PUT', url: 'api/commish/profile' });
      expect(request.request.body).toEqual({
        _email: 'ann@example.com',
        _name: 'Ann B',
        _password: 'old-password',
        _newPassword: '',
        _newConfirmedPassword: '',
      });
      request.flush({ success: true, errors: [] });

      expect(await updating).toEqual({ ok: true, value: 'saved' });
      expect(session.user()).toEqual({ name: 'Ann B', isAdmin: false });
    });

    it('logs the user out after a new password (PROFILE-03)', async () => {
      const { session, http } = await loggedInTab();

      const updating = session.updateProfile({ ...change, newPassword: 'new-password' });
      const request = http.expectOne('api/commish/profile');
      expect(request.request.body).toEqual(
        expect.objectContaining({
          _newPassword: 'new-password',
          _newConfirmedPassword: 'new-password',
        }),
      );
      request.flush({ success: true, errors: [], invalidateLogin: true });

      expect(await updating).toEqual({ ok: true, value: 'passwordChanged' });
      expect(session.loggedIn()).toBe(false);
    });

    it('logs the user out after a new email, which the API verifies by email (PROFILE-05)', async () => {
      const { session, http } = await loggedInTab();

      const updating = session.updateProfile({ ...change, email: 'new@example.com' });
      http
        .expectOne('api/commish/profile')
        .flush({ success: true, errors: [], invalidateLogin: true, sendEmail: true });

      expect(await updating).toEqual({ ok: true, value: 'emailChanged' });
      expect(session.loggedIn()).toBe(false);
    });

    it('gives the reason of a refused update and keeps the login (PROFILE-07)', async () => {
      const { session, http } = await loggedInTab();

      const updating = session.updateProfile(change);
      refuse(http.expectOne('api/commish/profile'), 'Wrong password.');

      expect(await updating).toEqual({ ok: false, message: 'Wrong password.' });
      expect(session.user()).toEqual({ name: 'Ann', isAdmin: false });
    });
  });

  it('ends the session, with the shared message, when an invitation finds it ended (W-33)', async () => {
    const tab = await reloadedLoggedInTab();

    const inviting = tab.session.invite({ email: 'bo@example.com', name: 'Bo', message: '' });
    tab.http
      .expectOne('api/commish/user/invite')
      .flush({ success: false, error: 'Unauthorized' }, unauthorized);

    expect((await inviting).ok).toBe(false);
    expect(tab.session.loggedIn()).toBe(false);
    expect(tab.toasts.toasts()).toEqual([expect.objectContaining({ message: EXPIRED })]);
  });
});
