import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { config, Subject } from 'rxjs';
import { HootDraftApi } from '../../api/hootdraft-api';
import type { Draft } from '../../domain/draft';
import type { Manager, Pick } from '../../domain/pick';
import { DraftStore } from '../../draft/draft.store';
import type { DraftLoadStatus } from '../../draft/draft.store';
import { ToastStore } from '../../shared/toast/toast.store';
import { draft } from '../home/draft-fixtures';
import { DraftIndexStore } from './draft-index.store';

const settingUp = (overrides: Partial<Draft> = {}) =>
  draft({ status: 'Setting Up', rounds: 3, ...overrides, id: 1 });
const inProgress = (overrides: Partial<Draft> = {}) =>
  settingUp({ status: 'In Progress', ...overrides });
const complete = (overrides: Partial<Draft> = {}) =>
  settingUp({ status: 'Complete', ...overrides });

const ANN = [{ name: 'Ann' }] as Manager[];
const LATE_MANAGERS = [{ name: 'Late' }] as Manager[];
const FIRST_PICK = [{ number: 1 }] as Pick[];
const SECOND_PICK = [{ number: 2 }] as Pick[];
const failure = () => new HttpErrorResponse({ status: 500 });

type Endpoint = 'managers' | 'commissionerManagers' | 'last' | 'next' | 'round';

/** A request as the store sends it: the endpoint and its arguments */
type Sent = readonly [Endpoint, ...unknown[]];

const IN_ORDER = { selectedOnly: true, ascending: true };
const MANAGERS: Sent = ['managers', 1];
const COMMISSIONER_MANAGERS: Sent = ['commissionerManagers', 1];
const LAST: Sent = ['last', 1, 5];
const NEXT: Sent = ['next', 1, 5];
const ROUND_1: Sent = ['round', 1, 1, IN_ORDER];
const ROUND_2: Sent = ['round', 1, 2, IN_ORDER];

/** Each request of the API, which the test answers when it wants to */
function fakeApi() {
  const requests: { sent: Sent; answer: Subject<unknown> }[] = [];
  const endpoint =
    (name: Endpoint) =>
    (...args: unknown[]) => {
      const answer = new Subject<unknown>();
      requests.push({ sent: [name, ...args], answer });

      return answer;
    };

  return {
    sent: () => requests.map(({ sent }) => sent),
    /** The newest request that was sent like this */
    of: (sent: Sent) => {
      const text = JSON.stringify(sent);
      const found = requests.filter((one) => JSON.stringify(one.sent) === text).at(-1);

      if (!found) {
        throw new Error(`No request ${text}`);
      }

      return {
        answer: (value: unknown) => {
          found.answer.next(value);
          found.answer.complete();
        },
        fail: (error: Error = failure()) => found.answer.error(error),
      };
    },
    api: {
      managers: endpoint('managers'),
      commissionerManagers: endpoint('commissionerManagers'),
      lastSelectedPicks: endpoint('last'),
      nextPicks: endpoint('next'),
      roundPicks: endpoint('round'),
    },
  };
}

function setUp(first: Draft) {
  const shown = signal<Draft | null>(first);
  const status = signal<DraftLoadStatus>('loaded');
  const server = fakeApi();

  TestBed.configureTestingModule({
    providers: [
      DraftIndexStore,
      { provide: DraftStore, useValue: { draft: shown, status } },
      { provide: HootDraftApi, useValue: server.api },
    ],
  });
  const store = TestBed.inject(DraftIndexStore);
  const toasts = TestBed.inject(ToastStore);
  const show = (next: Draft | null) => {
    shown.set(next);
    TestBed.tick();
  };
  TestBed.tick();

  return {
    store,
    status,
    server,
    show,
    messages: () => toasts.toasts().map(({ message }) => message),
  };
}

describe('DraftIndexStore, what it loads', () => {
  it('loads the public Managers of a Setting Up Draft', () => {
    const { store, server } = setUp(settingUp());

    expect(server.sent()).toEqual([MANAGERS]);
    expect(store.managers()).toBeNull();

    server.of(MANAGERS).answer(ANN);

    expect(store.managers()).toEqual(ANN);
  });

  it('loads the Commissioner list of the Managers for a viewer who may edit', () => {
    const { server } = setUp(settingUp({ editableByViewer: true }));

    expect(server.sent()).toEqual([COMMISSIONER_MANAGERS]);
  });

  it('loads the last five and the next five Picks of an In Progress Draft', () => {
    const { server } = setUp(inProgress());

    expect(server.sent()).toEqual([LAST, NEXT]);
  });

  it('does not load again for a change that keeps the ID, status, counter, and editor', () => {
    const { server, show } = setUp(inProgress());

    show(inProgress({ name: 'Renamed' }));

    expect(server.sent()).toHaveLength(2);
  });

  it('loads nothing while the Draft is not loaded', () => {
    const { server, status, show } = setUp(inProgress());

    status.set('connection-problem');
    show(inProgress({ counter: 1 }));

    expect(server.sent()).toHaveLength(2);
  });
});

describe('DraftIndexStore, the Rounds of a Complete Draft', () => {
  it('loads the Selected Picks of Round 1', () => {
    const { server } = setUp(complete());

    expect(server.sent()).toEqual([ROUND_1]);
  });

  it('loads the Picks of the Round that the viewer chooses', () => {
    const { store, server } = setUp(complete());
    server.of(ROUND_1).answer(FIRST_PICK);

    store.chooseRound(2);
    TestBed.tick();

    expect(store.round()).toBe(2);
    expect(store.roundPicks()).toBeNull();
    server.of(ROUND_2).answer(SECOND_PICK);
    expect(store.roundPicks()).toEqual(SECOND_PICK);
  });

  it('drops the late answer of an earlier Round', () => {
    const { store, server } = setUp(complete());
    const late = server.of(ROUND_1);

    store.chooseRound(2);
    TestBed.tick();
    server.of(ROUND_2).answer(SECOND_PICK);
    late.answer(FIRST_PICK);

    expect(store.roundPicks()).toEqual(SECOND_PICK);
  });

  it('starts a new Draft at Round 1', () => {
    const { store, show } = setUp(complete());
    store.chooseRound(2);
    TestBed.tick();

    show(draft({ id: 2, status: 'Complete', rounds: 3 }));

    expect(store.round()).toBe(1);
  });
});

describe('DraftIndexStore, updates', () => {
  it('keeps the Picks until the new ones arrive when the counter changes', () => {
    const { store, server, show } = setUp(inProgress());
    server.of(LAST).answer(FIRST_PICK);

    show(inProgress({ counter: 1 }));

    expect(store.lastPicks()).toEqual(FIRST_PICK);
    server.of(LAST).answer(SECOND_PICK);
    expect(store.lastPicks()).toEqual(SECOND_PICK);
  });

  it('loads the Managers after a reset, which leaves the counter as it was (W-39)', () => {
    const { store, server, show } = setUp(inProgress({ counter: 4 }));

    show(settingUp({ counter: 4 }));
    server.of(MANAGERS).answer(ANN);

    expect(store.managers()).toEqual(ANN);
  });

  it('clears the Picks on a new status', () => {
    const { store, server, show } = setUp(inProgress());
    server.of(LAST).answer(FIRST_PICK);

    show(complete());

    expect(store.lastPicks()).toBeNull();
  });

  it('loads the other list when the viewer may no longer edit, and drops the first', () => {
    const { store, server, show } = setUp(settingUp({ editableByViewer: true }));
    server.of(COMMISSIONER_MANAGERS).answer(ANN);

    show(settingUp());

    expect(store.managers()).toBeNull();
    expect(server.sent()).toContainEqual(MANAGERS);
  });
});

describe('DraftIndexStore, late answers', () => {
  it.each([
    ['an earlier Draft', () => draft({ id: 2, status: 'In Progress' })],
    ['an earlier counter', () => inProgress({ counter: 1 })],
  ])('drops the late answer of %s', (_, next) => {
    const { store, server, show } = setUp(inProgress());
    const late = server.of(LAST);

    show(next());
    late.answer(FIRST_PICK);

    expect(store.lastPicks()).toBeNull();
  });

  it('drops the late answer of an earlier status', () => {
    const { store, server, show } = setUp(settingUp());
    const late = server.of(MANAGERS);

    show(inProgress());
    late.answer(LATE_MANAGERS);

    expect(store.managers()).toBeNull();
  });

  it('drops the late answer for an earlier kind of viewer', () => {
    const { store, server, show } = setUp(settingUp({ editableByViewer: true }));
    const late = server.of(COMMISSIONER_MANAGERS);

    show(settingUp());
    late.answer(LATE_MANAGERS);

    expect(store.managers()).toBeNull();
  });
});

describe('DraftIndexStore, errors of the Managers and the Round Picks', () => {
  it('says so with a toast when the Managers do not load', () => {
    const { store, server, messages } = setUp(settingUp());

    server.of(MANAGERS).fail();

    expect(store.managers()).toBeNull();
    expect(messages()).toEqual(['Unable to load managers']);
  });

  it('marks the Round Picks as failed, with a toast, until another Round loads', () => {
    const { store, server, messages } = setUp(complete());

    server.of(ROUND_1).fail();

    expect(store.roundPicksFailed()).toBe(true);
    expect(messages()).toEqual(['Unable to load picks']);

    store.chooseRound(2);
    TestBed.tick();
    expect(store.roundPicksFailed()).toBe(false);
  });
});

describe('DraftIndexStore, errors of the last and next Picks', () => {
  it.each([
    { failing: LAST, loading: NEXT, failed: 'lastPicksFailed', kept: 'nextPicks' },
    { failing: NEXT, loading: LAST, failed: 'nextPicksFailed', kept: 'lastPicks' },
  ] as const)('marks $failed alone, and keeps $kept', ({ failing, loading, failed, kept }) => {
    const { store, server, messages } = setUp(inProgress());

    server.of(failing).fail();
    server.of(loading).answer(FIRST_PICK);

    expect(store[failed]()).toBe(true);
    expect(store[kept]()).toEqual(FIRST_PICK);
    expect(messages()).toEqual([]);
  });

  it('drops the error text when a later update loads', () => {
    const { store, server, show } = setUp(inProgress());
    server.of(LAST).fail();

    show(inProgress({ counter: 1 }));
    server.of(LAST).answer(FIRST_PICK);

    expect(store.lastPicksFailed()).toBe(false);
  });
});

describe('DraftIndexStore, a defect of the client', () => {
  const thrown: unknown[] = [];

  beforeEach(() => {
    config.onUnhandledError = (error) => thrown.push(error);
  });

  afterEach(() => {
    config.onUnhandledError = null;
    thrown.length = 0;
  });

  it('is not shown as data that did not load', async () => {
    const { store, server, messages } = setUp(settingUp());
    const defect = new TypeError('a defect in the mapping');

    server.of(MANAGERS).fail(defect);
    await new Promise((resolve) => setTimeout(resolve));

    expect(thrown).toEqual([defect]);
    expect(store.managers()).toBeNull();
    expect(messages()).toEqual([]);
  });
});
