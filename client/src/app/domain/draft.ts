import type { DepthChartPositionId, DraftId } from './ids';
import type { Commissioner } from './user';

/** The Leagues of GLOSSARY.md. The API calls this the Draft's "sport". */
export const LEAGUES = ['NFL', 'NFLE', 'MLB', 'NBA', 'NHL', 'S15'] as const;
export type League = (typeof LEAGUES)[number];

/** In the order of a Draft's life */
export const DRAFT_STATUSES = ['Setting Up', 'In Progress', 'Complete'] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];

export type DraftStyle = 'Standard' | 'Serpentine';

/** An abbreviation and its display name, for example `{ GNB: 'Green Bay Packers' }`. */
export type NameMap = Readonly<Record<string, string>>;

/** The display name of each Draft Style */
export type StyleNames = Readonly<Record<DraftStyle, string>>;

export interface DraftIdentity {
  id: DraftId;
  name: string;
  commissioner: Commissioner;
}

/** A Draft that a Draft Password hides from this viewer. The viewer knows its name and Commissioner only. */
export interface LockedDraft extends DraftIdentity {
  locked: true;
}

export interface Draft extends DraftIdentity {
  locked: false;
  league: League;
  status: DraftStatus;
  /** The API's display text of the status, for example "Completed" */
  statusText: string;
  style: DraftStyle;
  rounds: number;
  /** Goes up each time a Pick changes. A poll asks for the Picks changed since the counter it last saw. */
  counter: number;
  currentRound: number;
  /** The number of the current Pick across the whole Draft */
  currentPick: number;
  usesDepthCharts: boolean;
  hasDraftPassword: boolean;
  /** True for the Draft's Commissioner and for an Admin */
  editableByViewer: boolean;
  createTime: Date;
  startTime: Date | null;
  endTime: Date | null;
  statsGeneratedTime: Date | null;
}

export type ViewedDraft = Draft | LockedDraft;

export interface DepthChartPosition {
  id: DepthChartPositionId;
  draftId: DraftId;
  position: string;
  slots: number;
  displayOrder: number;
}

/** What the Draft list filters by: the Leagues, and the Draft statuses with the text that the API gives each. */
export interface DraftFilterOptions {
  leagues: League[];
  statuses: { status: DraftStatus; text: string }[];
}

/** The names of the Leagues and Draft Styles that the settings of a Draft choose from. */
export interface DraftChoices {
  leagues: NameMap;
  styles: StyleNames;
}

/** The names that a Draft's League uses, which `/draft/{id}?get_draft_data=true` adds. */
export interface LeagueData extends DraftChoices {
  statuses: NameMap;
  teams: NameMap;
  historicalTeams: NameMap;
  positions: NameMap;
  depthChartPositions: DepthChartPosition[];
}

/** What a Commissioner sets when they create or edit a Draft. */
export interface DraftSettings {
  name: string;
  league: League;
  style: DraftStyle;
  rounds: number;
  draftPassword: string | null;
  usesDepthCharts: boolean;
  depthChartPositions: { position: string; slots: number }[];
}

/** The Round Time of one Round, or with `round` null, of every Round. */
export interface RoundTime {
  round: number | null;
  seconds: number;
}

/** The Manager with the longest or shortest Pick Durations, and the seconds. */
export interface ManagerSeconds {
  managerName: string | null;
  seconds: number;
}

export interface RoundSeconds {
  round: number;
  seconds: number;
}

/** A team or a position, and how many Selected Picks have it. */
export interface NameCount {
  name: string;
  count: number;
}

export interface DraftStats {
  draftId: DraftId;
  draftingSeconds: number;
  longestAveragePick: ManagerSeconds;
  shortestAveragePick: ManagerSeconds;
  longestSinglePick: ManagerSeconds;
  shortestSinglePick: ManagerSeconds;
  averagePickSeconds: number;
  longestRound: RoundSeconds;
  shortestRound: RoundSeconds;
  averageRoundSeconds: number;
  mostDraftedTeam: NameCount;
  leastDraftedTeam: NameCount;
  mostDraftedPosition: NameCount;
  leastDraftedPosition: NameCount;
}

/** A Draft as its Commissioner edits it, with the choices of each setting. */
export interface EditableDraft extends DraftChoices {
  id: DraftId;
  status: DraftStatus;
  settings: DraftSettings;
  statuses: NameMap;
}

/** The settings that a new Draft starts with, and the choices of each. */
export interface NewDraftDefaults extends DraftChoices {
  league: League;
  style: DraftStyle;
}
