import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { HootDraftApi } from '../api/hootdraft-api';
import type { LeagueData, ViewedDraft } from '../domain/draft';
import { draftIdFrom } from '../domain/ids';
import { draft, lockedDraft } from '../features/home/draft-fixtures';
import { ToastStore } from '../shared/toast/toast.store';
import type { DraftUpdate } from './draft-updates';
import { DraftUpdates } from './draft-updates';
import { DraftStore, MOST_FAILED_POLLS } from './draft.store';

@Component({ template: '' })
class Blank {}

const LEAGUE_DATA = { teams: { GNB: 'Green Bay Packers' } } as unknown as LeagueData;
const inProgress = (id = 1, counter = 0) => draft({ id, status: 'In Progress', counter });

/** A source that the test drives, and that counts its subscriptions */
class FakeUpdates extends DraftUpdates {
  followed: ViewedDraft[] = [];
  open = 0;
  private stream = new Subject<DraftUpdate>();

  follow(followedDraft: ViewedDraft): Observable<DraftUpdate> {
    this.followed.push(followedDraft);
    this.stream = new Subject<DraftUpdate>();

    return new Observable<DraftUpdate>((subscriber) => {
      this.open += 1;
      const subscription = this.stream.subscribe(subscriber);

      return () => {
        this.open -= 1;
        subscription.unsubscribe();
      };
    });
  }

  send(update: DraftUpdate) {
    this.stream.next(update);
  }

  poll(polled: ViewedDraft) {
    this.send({ ok: true, draft: polled });
  }

  fail() {
    this.send({ ok: false });
  }
}

const refused = (status: number) => () =>
  throwError(() => new HttpErrorResponse({ status, statusText: 'No' }));
const found = (viewed: ViewedDraft) => () => of({ draft: viewed, leagueData: LEAGUE_DATA });

function setUp(loads: Partial<Record<number, () => Observable<unknown>>> = {}) {
  const updates = new FakeUpdates();
  const requested: number[] = [];

  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'home', component: Blank },
        { path: 'draft/:draft_id', component: Blank },
        { path: 'draft/:draft_id/board', component: Blank },
        { path: 'commish/draft/:draft_id/edit', component: Blank },
      ]),
      { provide: DraftUpdates, useValue: updates },
      {
        provide: HootDraftApi,
        useValue: {
          draftWithLeagueData: (id: number) => {
            requested.push(id);

            return (loads[id] ?? found(inProgress(id)))();
          },
        },
      },
    ],
  });

  return {
    store: TestBed.inject(DraftStore),
    updates,
    requested,
    toasts: TestBed.inject(ToastStore),
    router: TestBed.inject(Router),
  };
}

const id = draftIdFrom;
const messages = (toasts: InstanceType<typeof ToastStore>) =>
  toasts.toasts().map(({ message }) => message);

describe('DraftStore loading', () => {
  it('loads the Draft with the names of its League', () => {
    const { store } = setUp();

    store.open(id(1));

    expect(store.status()).toBe('loaded');
    expect(store.draft()?.id).toBe(1);
    expect(store.leagueData()).toBe(LEAGUE_DATA);
    expect(store.commissioner()).toEqual(draft({ id: 1 }).commissioner);
  });

  it('is loading until the API answers', () => {
    const answer = new Subject();
    const { store } = setUp({ 1: () => answer });

    store.open(id(1));

    expect(store.status()).toBe('loading');
    expect(store.draft()).toBeNull();
  });

  it('reports a Draft that does not exist, with one toast (W-07)', () => {
    const { store, toasts } = setUp({ 9: refused(404) });

    store.open(id(9));

    expect(store.status()).toBe('not-found');
    expect(messages(toasts)).toHaveLength(1);
  });

  it('reports another failure to load as an error, with one toast', () => {
    const { store, toasts, updates } = setUp({ 1: refused(500) });

    store.open(id(1));

    expect(store.status()).toBe('error');
    expect(messages(toasts)).toHaveLength(1);
    expect(updates.followed).toEqual([]);
  });

  it('loads again for a new :draft_id', () => {
    const { store, requested, updates } = setUp();

    store.open(id(1));
    store.open(id(2));

    expect(requested).toEqual([1, 2]);
    expect(store.draft()?.id).toBe(2);
    expect(updates.open).toBe(1);
  });

  it('does not load again for the Draft that shows', () => {
    const { store, requested } = setUp();

    store.open(id(1));
    store.open(id(1));

    expect(requested).toEqual([1]);
  });

  it('keeps the answer of the last request when an older one comes late', () => {
    const first = new Subject();
    const { store } = setUp({ 1: () => first });

    store.open(id(1));
    store.open(id(2));
    first.next({ draft: inProgress(1), leagueData: LEAGUE_DATA });

    expect(store.draft()?.id).toBe(2);
  });
});

describe('DraftStore following updates', () => {
  it('follows the loaded Draft with one subscription, however many screens read it (W-13)', () => {
    const { store, updates } = setUp();

    store.open(id(1));
    store.open(id(1));
    store.draft();
    store.draft();

    expect(updates.followed).toHaveLength(1);
    expect(updates.open).toBe(1);
  });

  it('shows a changed Draft', () => {
    const { store, updates } = setUp();
    store.open(id(1));

    updates.poll(inProgress(1, 5));

    expect(store.draft()?.counter).toBe(5);
  });

  it('keeps the same object for a Draft that did not change', () => {
    const { store, updates } = setUp();
    store.open(id(1));
    const before = store.draft();

    updates.poll(inProgress(1));

    expect(store.draft()).toBe(before);
  });

  it('shows a Complete Draft', () => {
    const { store, updates } = setUp();
    store.open(id(1));

    updates.poll(draft({ id: 1, status: 'Complete', statusText: 'Completed' }));

    expect(store.draft()?.status).toBe('Complete');
  });

  it('shows the Setting Up Draft after a reset, with the counter unchanged (W-39)', () => {
    const { store, updates } = setUp();
    store.open(id(1));

    updates.poll(draft({ id: 1, status: 'Setting Up', counter: 0 }));

    expect(store.draft()?.status).toBe('Setting Up');
    expect(store.leagueData()).toBe(LEAGUE_DATA);
  });

  it('stops following when the viewer leaves the Draft', () => {
    const { store, updates } = setUp();
    store.open(id(1));

    store.close();

    expect(updates.open).toBe(0);
    expect(store.status()).toBe('idle');
    expect(store.draft()).toBeNull();
  });

  it('stops following when the store is destroyed', () => {
    const { store, updates } = setUp();
    store.open(id(1));

    TestBed.resetTestingModule();

    expect(updates.open).toBe(0);
  });
});

describe('DraftStore and the Draft Password', () => {
  it('reports a locked Draft with its name and Commissioner', () => {
    const { store } = setUp({ 1: found(lockedDraft(1, 'Secret')) });

    store.open(id(1));

    expect(store.status()).toBe('locked');
    expect(store.draft()).toBeNull();
    expect(store.lockedDraft()?.name).toBe('Secret');
    expect(store.commissioner()?.name).toBe('Ann');
  });

  it('shows the Draft after a reload that the Draft Password opens', () => {
    let password = false;
    const { store, updates } = setUp({
      1: () => of({ draft: password ? inProgress(1) : lockedDraft(1, 'Secret'), leagueData: null }),
    });
    store.open(id(1));

    password = true;
    store.reload();

    expect(store.status()).toBe('loaded');
    expect(store.lockedDraft()).toBeNull();
    expect(updates.followed.map(({ locked }) => locked)).toEqual([true, false]);
  });
});

describe('DraftStore failed polls', () => {
  it('gives a warning toast after a failed poll, and the old toasts close (DRAFT-12)', () => {
    const { store, updates, toasts } = setUp();
    store.open(id(1));
    toasts.error('Old');

    updates.fail();

    expect(messages(toasts)).toHaveLength(1);
    expect(messages(toasts)[0]).toContain('trouble loading this draft');
    expect(store.status()).toBe('loaded');
  });

  it('reports a connection problem after five failed polls, and stops following', () => {
    const { store, updates } = setUp();
    store.open(id(1));

    for (let failure = 1; failure < MOST_FAILED_POLLS; failure += 1) {
      updates.fail();
      expect(store.status()).toBe('loaded');
    }

    updates.fail();

    expect(store.status()).toBe('connection-problem');
    expect(updates.open).toBe(0);
  });

  it('counts failures in a row only', () => {
    const { store, updates } = setUp();
    store.open(id(1));

    for (let round = 0; round < 3; round += 1) {
      updates.fail();
      updates.fail();
      updates.fail();
      updates.fail();
      updates.poll(inProgress(1, round + 1));
    }

    expect(store.status()).toBe('loaded');
  });
});

describe('DraftStore and the route', () => {
  it('opens the Draft of the route, keeps it across its screens, and closes it on /home', async () => {
    const { store, router, requested, updates } = setUp();

    await router.navigateByUrl('/draft/3');
    await router.navigateByUrl('/draft/3/board');

    expect(store.draft()?.id).toBe(3);
    expect(requested).toEqual([3]);

    await router.navigateByUrl('/home');

    expect(store.status()).toBe('idle');
    expect(updates.open).toBe(0);
  });

  it('opens the Draft of a Commissioner route', async () => {
    const { store, router } = setUp();

    await router.navigateByUrl('/commish/draft/4/edit');

    expect(store.draft()?.id).toBe(4);
  });
});

describe('DraftStore retries', () => {
  it('loads a Draft that failed again when another screen of the Draft opens', () => {
    let failing = true;
    const { store, requested } = setUp({
      1: () => (failing ? refused(500)() : found(inProgress(1))()),
    });
    store.open(id(1));

    failing = false;
    store.open(id(1));

    expect(requested).toEqual([1, 1]);
    expect(store.status()).toBe('loaded');
  });

  it('shows an error, not a loading Draft, when the client has a defect', () => {
    // RxJS reports the rethrown error from a timer, which the test never runs
    vi.useFakeTimers();
    const { store } = setUp({ 1: () => throwError(() => new Error('defect')) });

    store.open(id(1));

    expect(store.status()).toBe('error');
    vi.useRealTimers();
  });

  it('keeps the same object when the dates and the Commissioner did not change', () => {
    const { store, updates } = setUp();
    store.open(id(1));
    const before = store.draft();

    updates.poll(inProgress(1));
    updates.poll({
      ...inProgress(1),
      createTime: new Date(inProgress(1).createTime),
      commissioner: { ...inProgress(1).commissioner },
    });

    expect(store.draft()).toBe(before);
  });
});
