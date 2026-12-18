import { provideHttpClient, withInterceptors } from '@angular/common/http';
import type { TestRequest } from '@angular/common/http/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { apiInterceptors } from '../../api/api-interceptors';
import { RouteHistoryStore } from '../../session/route-history.store';
import { ToastStore } from '../../shared/toast/toast.store';
import Profile from './profile';

@Component({ template: '' })
class Blank {}

async function openProfile() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors(apiInterceptors)),
      provideHttpClientTesting(),
      provideRouter([
        { path: 'login', component: Blank },
        { path: 'home', component: Blank },
        { path: 'draft/7', component: Blank },
        { path: 'profile', component: Profile, data: { authRoute: true } },
      ]),
    ],
  });
  const router = TestBed.inject(Router);
  const http = TestBed.inject(HttpTestingController);
  TestBed.inject(RouteHistoryStore);
  await router.navigateByUrl('/draft/7');
  await router.navigateByUrl('/profile');

  const fixture = TestBed.createComponent(Profile);
  fixture.detectChanges();
  http.expectOne('api/commish/profile').flush({ id: 1, email: 'ann@example.com', name: 'Ann' });
  await vi.waitFor(() => {
    fixture.detectChanges();
    expect(field(fixture, 'profile-email')).not.toBeNull();
  });

  return { fixture, http, router, toasts: TestBed.inject(ToastStore) };
}

function field(fixture: ComponentFixture<Profile>, id: string): HTMLInputElement {
  return root(fixture).querySelector<HTMLInputElement>(`#${id}`)!;
}

function enter(fixture: ComponentFixture<Profile>, id: string, value: string) {
  const input = field(fixture, id);
  input.value = value;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new Event('blur'));
  fixture.detectChanges();
}

function submit(fixture: ComponentFixture<Profile>) {
  root(fixture)
    .querySelector('form')!
    .dispatchEvent(new Event('submit', { cancelable: true }));
}

function root(fixture: ComponentFixture<Profile>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function saveButton(fixture: ComponentFixture<Profile>): HTMLButtonElement {
  return root(fixture).querySelector<HTMLButtonElement>('button[type=submit]')!;
}

function warning(fixture: ComponentFixture<Profile>) {
  return root(fixture).querySelector('[data-testid=email-change-warning]');
}

function text(fixture: ComponentFixture<Profile>): string {
  return root(fixture).textContent;
}

async function save(
  tab: Awaited<ReturnType<typeof openProfile>>,
  response: object,
): Promise<TestRequest> {
  enter(tab.fixture, 'profile-password', 'old-password');
  submit(tab.fixture);
  const request = tab.http.expectOne({ method: 'PUT', url: 'api/commish/profile' });
  request.flush({ success: true, errors: [], ...response });
  await tab.fixture.whenStable();

  return request;
}

describe('Profile', () => {
  it('shows the saved values and a disabled button (PROFILE-01)', async () => {
    const { fixture } = await openProfile();

    expect(field(fixture, 'profile-email').value).toBe('ann@example.com');
    expect(field(fixture, 'profile-name').value).toBe('Ann');
    expect(saveButton(fixture).disabled).toBe(true);
  });

  it('limits the length of the fields, as the AngularJS inputs do', async () => {
    const { fixture } = await openProfile();

    for (const id of [
      'profile-email',
      'profile-name',
      'profile-password',
      'profile-new-password',
      'profile-new-confirmed',
    ]) {
      expect(field(fixture, id).maxLength).toBe(255);
    }
  });

  it('shows the validation messages (PROFILE-06)', async () => {
    const { fixture } = await openProfile();

    enter(fixture, 'profile-email', '');
    enter(fixture, 'profile-name', '');
    enter(fixture, 'profile-password', '1234567');
    enter(fixture, 'profile-new-password', '1234567');
    enter(fixture, 'profile-new-confirmed', 'different');

    for (const message of [
      'Email is missing',
      'Name is missing',
      'Password is too short - 8 characters minimum',
      'New password is too short - 8 characters minimum',
      'New passwords do not match.',
    ]) {
      expect(text(fixture)).toContain(message);
    }
    expect(saveButton(fixture).disabled).toBe(true);
  });

  it('shows the email warning for a new address only (PROFILE-04)', async () => {
    const { fixture } = await openProfile();

    enter(fixture, 'profile-email', 'ANN@example.com');
    expect(warning(fixture)).toBeNull();

    enter(fixture, 'profile-email', 'bo@example.com');
    expect(warning(fixture)).not.toBeNull();
  });

  it('sends the name trimmed', async () => {
    const tab = await openProfile();
    enter(tab.fixture, 'profile-name', '  Ann B  ');

    const request = await save(tab, {});

    expect(request.request.body).toEqual(expect.objectContaining({ _name: 'Ann B' }));
  });

  it('goes to the last route that is not an auth route after a save (PROFILE-02)', async () => {
    const tab = await openProfile();

    await save(tab, {});

    expect(tab.router.url).toBe('/draft/7');
    expect(tab.toasts.toasts()).toEqual([
      expect.objectContaining({ message: 'User profile information updated!' }),
    ]);
  });

  it('goes to /login after a new password (PROFILE-03)', async () => {
    const tab = await openProfile();
    enter(tab.fixture, 'profile-new-password', 'new-password');
    enter(tab.fixture, 'profile-new-confirmed', 'new-password');

    await save(tab, { invalidateLogin: true });

    expect(tab.router.url).toBe('/login');
    expect(tab.toasts.toasts()[0].message).toContain('Since you changed your password');
  });

  it('goes to /home after a new email (PROFILE-05)', async () => {
    const tab = await openProfile();
    enter(tab.fixture, 'profile-email', 'bo@example.com');

    await save(tab, { invalidateLogin: true, sendEmail: true });

    expect(tab.router.url).toBe('/home');
    expect(tab.toasts.toasts()[0].message).toContain('Your email was updated');
  });

  it('stays on the form with the API messages after a refused update (PROFILE-07)', async () => {
    const tab = await openProfile();
    enter(tab.fixture, 'profile-password', 'wrong-password');
    submit(tab.fixture);

    tab.http
      .expectOne('api/commish/profile')
      .flush({ success: false, errors: ['Wrong password.'] }, { status: 400, statusText: 'Bad' });
    await tab.fixture.whenStable();

    expect(tab.router.url).toBe('/profile');
    expect(tab.toasts.toasts()).toEqual([
      expect.objectContaining({ title: 'Unable to update your user profile' }),
    ]);
  });
});
