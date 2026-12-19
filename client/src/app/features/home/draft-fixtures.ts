import type { Draft, LockedDraft } from '../../domain/draft';
import type { DraftId, UserId } from '../../domain/ids';
import type { Commissioner } from '../../domain/user';

const id = (value: number) => value as DraftId;
const userId = (value: number) => value as UserId;

const FIXTURE_COMMISSIONER: Commissioner = { id: userId(1), name: 'Ann' };

export function draft(overrides: Omit<Partial<Draft>, 'id'> & { id: number }): Draft {
  return {
    locked: false,
    name: `Draft ${overrides.id}`,
    commissioner: FIXTURE_COMMISSIONER,
    league: 'NFL',
    status: 'Setting Up',
    statusText: 'Setting Up',
    style: 'Standard',
    rounds: 1,
    counter: 0,
    currentRound: 1,
    currentPick: 1,
    usesDepthCharts: false,
    hasDraftPassword: false,
    editableByViewer: false,
    createTime: new Date('2026-12-01T10:00:00Z'),
    startTime: null,
    endTime: null,
    statsGeneratedTime: null,
    ...overrides,
    id: id(overrides.id),
  };
}

export function lockedDraft(idValue: number, name: string): LockedDraft {
  return { locked: true, id: id(idValue), name, commissioner: FIXTURE_COMMISSIONER };
}
