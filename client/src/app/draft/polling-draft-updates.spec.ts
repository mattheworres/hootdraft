import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';
import { of, throwError } from 'rxjs';
import { HootDraftApi } from '../api/hootdraft-api';
import type { ViewedDraft } from '../domain/draft';
import { draft, lockedDraft } from '../features/home/draft-fixtures';
import type { DraftUpdate } from './draft-updates';
import { DraftUpdates } from './draft-updates';
import { POLL_INTERVAL_MS, PollingDraftUpdates } from './polling-draft-updates';

const inProgress = draft({ id: 1, status: 'In Progress' });

function setUp(poll: () => Observable<ViewedDraft>) {
  const requests = { count: 0 };

  TestBed.configureTestingModule({
    providers: [
      { provide: DraftUpdates, useClass: PollingDraftUpdates },
      {
        provide: HootDraftApi,
        useValue: {
          draft: () => {
            requests.count += 1;

            return poll();
          },
        },
      },
    ],
  });

  const updates: DraftUpdate[] = [];
  const completed = { value: false };
  const subscription = TestBed.inject(DraftUpdates)
    .follow(inProgress)
    .subscribe({
      next: (update) => updates.push(update),
      complete: () => (completed.value = true),
    });

  return { requests, updates, completed, subscription, source: TestBed.inject(DraftUpdates) };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('polling Draft updates', () => {
  it('asks each 2.75 seconds, and not before', () => {
    const { requests } = setUp(() => of(inProgress));

    vi.advanceTimersByTime(POLL_INTERVAL_MS - 1);
    expect(requests.count).toBe(0);

    vi.advanceTimersByTime(1);
    expect(requests.count).toBe(1);

    vi.advanceTimersByTime(POLL_INTERVAL_MS * 2);
    expect(requests.count).toBe(3);
    expect(POLL_INTERVAL_MS).toBe(2750);
  });

  it('stops asking when the subscriber leaves', () => {
    const { requests, subscription } = setUp(() => of(inProgress));
    vi.advanceTimersByTime(POLL_INTERVAL_MS);

    subscription.unsubscribe();
    vi.advanceTimersByTime(POLL_INTERVAL_MS * 5);

    expect(requests.count).toBe(1);
  });

  it('gives each Draft that the API answers', () => {
    const changed = draft({ id: 1, status: 'In Progress', counter: 2 });
    const { updates } = setUp(() => of(changed));

    vi.advanceTimersByTime(POLL_INTERVAL_MS);

    expect(updates).toEqual([{ ok: true, draft: changed }]);
  });

  it('reports a failed poll and goes on', () => {
    let fail = true;
    const { updates } = setUp(() =>
      fail ? throwError(() => new HttpErrorResponse({ status: 500 })) : of(inProgress),
    );

    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    fail = false;
    vi.advanceTimersByTime(POLL_INTERVAL_MS);

    expect(updates.map(({ ok }) => ok)).toEqual([false, true]);
  });

  it('ends after the Draft is Complete (W-11 and DRAFT-13)', () => {
    const complete = draft({ id: 1, status: 'Complete' });
    const { requests, updates, completed } = setUp(() => of(complete));

    vi.advanceTimersByTime(POLL_INTERVAL_MS * 4);

    expect(updates).toEqual([{ ok: true, draft: complete }]);
    expect(completed.value).toBe(true);
    expect(requests.count).toBe(1);
  });

  it('ends after a reset to Setting Up (W-39)', () => {
    const reset = draft({ id: 1, status: 'Setting Up' });
    const { requests, completed } = setUp(() => of(reset));

    vi.advanceTimersByTime(POLL_INTERVAL_MS * 4);

    expect(completed.value).toBe(true);
    expect(requests.count).toBe(1);
  });

  it('does not poll a Setting Up Draft, a Complete Draft or a locked Draft', () => {
    const { source, requests } = setUp(() => of(inProgress));

    for (const quiet of [
      draft({ id: 2, status: 'Setting Up' }),
      draft({ id: 3, status: 'Complete' }),
      lockedDraft(4, 'Secret'),
    ]) {
      let completed = false;
      source.follow(quiet).subscribe({ complete: () => (completed = true) });
      expect(completed).toBe(true);
    }

    vi.advanceTimersByTime(POLL_INTERVAL_MS * 3);

    // Only the first Draft of setUp() polls
    expect(requests.count).toBe(3);
  });
});
