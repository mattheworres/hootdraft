import type { League, NameMap } from './draft';
import type { DepthChartPositionId, DraftId, ManagerId, PickId, ProPlayerId } from './ids';

export interface Manager {
  id: ManagerId;
  draftId: DraftId;
  name: string;
  draftOrder: number;
}

export interface PlayerName {
  firstName: string;
  lastName: string;
}

/** The player of a Selected Pick, as the Commissioner entered it. */
export interface PickPlayer extends PlayerName {
  team: string;
  position: string;
}

export interface Pick {
  id: PickId;
  draftId: DraftId;
  managerId: ManagerId;
  /** Missing where the API leaves it out: the Picks of one Manager */
  managerName: string | null;
  round: number;
  /** The Pick number across the whole Draft */
  number: number;
  /** The player of a Selected Pick, null for an Unselected Pick */
  player: PickPlayer | null;
  /** The moment the Pick was selected */
  pickTime: Date | null;
  /** The Pick Duration in seconds */
  duration: number | null;
  /** The Draft's counter when the Pick last changed */
  counter: number | null;
  depthChartPositionId: DepthChartPositionId | null;
  /** The current Pick. The API calls it `on_the_clock`. */
  isCurrent: boolean;
}

export interface ProPlayer {
  id: ProPlayerId;
  league: League;
  firstName: string;
  lastName: string;
  team: string;
  position: string;
}

/** What a poll of an In Progress Draft brings: the Picks that changed, the Pick Timer, and the new counter. */
export interface PickUpdates {
  changedPicks: Pick[];
  currentPick: Pick | null;
  previousPick: Pick | null;
  /** Null when the Draft has no Round Times */
  secondsRemaining: number | null;
  counter: number;
}

/** The state of the current Pick for the Commissioner's Pick entry. */
export interface PickEntryState {
  currentPick: Pick;
  teams: NameMap;
  historicalTeams: NameMap;
  positions: NameMap;
  lastPicks: Pick[];
  nextPicks: Pick[];
}

/** One position of a Manager's Depth Chart. The position with a null ID holds the Picks without a position. */
export interface ManagerDepthChartPosition {
  positionId: DepthChartPositionId | null;
  position: string;
  slots: number | null;
  picks: Pick[];
}

/** The answer to an entered Pick. On the last Pick the Draft becomes Complete and gets its Draft Stats. */
export interface AddedPick {
  pick: Pick;
  nextPick: Pick | null;
  draftComplete: boolean;
  lastPicks: Pick[];
  nextPicks: Pick[];
}
