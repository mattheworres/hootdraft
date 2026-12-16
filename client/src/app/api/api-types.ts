/*
 * The API's JSON, field for field. These names are the API's, not GLOSSARY.md's: `draft_sport` is the League, and
 * a "player" is a Pick. Nothing outside src/app/api/ imports this file. mapping.ts turns these into the client types.
 */

/** A number, or a string that PHP sends where a column came back as text. */
export type ApiNumeric = number | string;

/** The answer to most actions: `success`, `errors`, and the fields that the action adds. */
export interface ApiResponse {
  success: boolean;
  errors: string[];
}

/** Stored values of `draft_status`. `locked` replaces the status when a Draft Password hides the Draft. */
export type ApiDraftStatus = 'undrafted' | 'in_progress' | 'complete';
export type ApiDraftStyle = 'serpentine' | 'standard';

/** An abbreviation and its display name, for example `{ GNB: 'Green Bay Packers' }`. */
export type ApiNameMap = Record<string, string>;

/** The Draft row as `/draft/{id}`, `/drafts` and `/drafts/{commish_id}` send it to a viewer who may see it. */
export interface ApiDraft {
  draft_id: number;
  commish_id: number;
  commish_name: string | null;
  draft_name: string;
  draft_sport: string;
  draft_status: ApiDraftStatus;
  draft_style: ApiDraftStyle;
  draft_rounds: number;
  draft_counter: number;
  /** "2026-12-15 23:15:41 UTC" */
  draft_start_time: string | null;
  draft_end_time: string | null;
  /** "2026-12-15 23:15:41", without the "UTC" of the other times */
  draft_stats_generated: string | null;
  draft_create_time: string;
  draft_current_round: number;
  draft_current_pick: number;
  nfl_extended: number;
  /** A boolean on `/draft/{id}`. 0 or 1 in the lists. */
  using_depth_charts: boolean | number;
  setting_up: boolean;
  in_progress: boolean;
  complete: boolean;
  display_status: string;
  /** True when the Draft has no Draft Password */
  draft_visible: boolean;
  /** True when the viewer is the Commissioner of the Draft or an Admin */
  commish_editable: boolean;
  is_locked: false;
}

/** The Draft row when a Draft Password hides it from this viewer: the hidden fields are blanked. */
export interface ApiLockedDraft {
  draft_id: number;
  commish_id: number;
  commish_name: string | null;
  draft_name: string;
  draft_status: 'locked';
  display_status: 'Locked';
  draft_visible: false;
  commish_editable: false;
  is_locked: true;
}

export type ApiViewedDraft = ApiDraft | ApiLockedDraft;

/** `/draft/{id}?get_draft_data=true` adds these to a Draft that is not locked. */
export interface ApiDraftData {
  sports: ApiNameMap;
  styles: ApiNameMap;
  statuses: ApiNameMap;
  teams: ApiNameMap;
  historical_teams: ApiNameMap;
  positions: ApiNameMap;
  depthChartPositions?: ApiDepthChartPosition[];
}

/** `GET /commish/draft/{id}`: the stored row for its Commissioner, with the Draft Password and the options. Its times have no "UTC". */
export interface ApiCommishDraft extends Omit<
  ApiDraft,
  | 'using_depth_charts'
  | 'setting_up'
  | 'in_progress'
  | 'complete'
  | 'display_status'
  | 'draft_visible'
  | 'commish_editable'
  | 'is_locked'
> {
  draft_password: string | null;
  using_depth_charts: boolean;
  sports: ApiNameMap;
  styles: ApiNameMap;
  statuses: ApiNameMap;
  depthChartPositions: ApiDepthChartPosition[];
}

/** `GET /commish/draft/create`: the defaults for a new Draft. */
export interface ApiDraftCreateDefaults {
  draft_id: null;
  commish_id: number;
  commish_name: string;
  draft_name: null;
  draft_sport: string;
  draft_style: ApiDraftStyle;
  draft_rounds: null;
  draft_password: null;
  sports: ApiNameMap;
  styles: ApiNameMap;
}

/** `GET /admin/drafts`: each Complete Draft, with its Draft Password column. */
export interface ApiAdminDraft extends Omit<
  ApiDraft,
  'draft_visible' | 'commish_editable' | 'is_locked'
> {
  draft_password: string | null;
}

/** The body of `POST /commish/draft` and `PUT /commish/draft/{id}`. */
export interface ApiDraftRequest {
  name: string;
  sport: string;
  style: ApiDraftStyle;
  rounds: number;
  password: string | null;
  using_depth_charts: boolean;
  depthChartPositions: { position: string; slots: number }[];
}

export interface ApiDraftResponse extends ApiResponse {
  /** The saved row only, without the display and viewer fields of `ApiDraft` */
  draft: { draft_id: ApiNumeric };
}

export interface ApiDraftOptions extends ApiResponse {
  sports: ApiNameMap;
  statuses: ApiNameMap;
}

export interface ApiManager {
  manager_id: number;
  draft_id: number;
  manager_name: string;
  draft_order: number;
}

export interface ApiManagerResponse extends ApiResponse {
  manager: ApiManager;
}

export interface ApiManagersResponse extends ApiResponse {
  managers: ApiManager[];
}

/** A Pick. The table and the API still call it a "player". */
export interface ApiPick {
  player_id: number;
  manager_id: number;
  draft_id: number;
  first_name: string | null;
  last_name: string | null;
  team: string | null;
  position: string | null;
  player_counter: number | null;
  /** "2026-12-15 23:15:41" */
  pick_time: string | null;
  pick_duration: number | null;
  player_round: number;
  /** The Pick number across the whole Draft */
  player_pick: number;
  depth_chart_position_id: number | null;
  position_eligibility: string | null;
  /** Missing from the Picks of one Manager */
  manager_name?: string;
  selected: boolean;
  /** Missing from the lists that do not mark the current Pick */
  on_the_clock?: boolean;
  /** Only in `/draft/{id}/picks/search` */
  search_score?: number;
}

/** The body of `POST` and `PUT /commish/draft/{id}/pick/{player_id}`. */
export interface ApiPickRequest {
  first_name: string;
  last_name: string;
  team: string;
  position: string;
}

export interface ApiAllPicks extends ApiResponse {
  /** One list for each Round, in Draft Board order */
  allPicks: ApiPick[][];
}

export interface ApiUpdatedPicks extends ApiResponse {
  /** This and the fields down to `seconds_remaining` are left out when no Pick changed */
  updated_picks?: ApiPick[];
  current_pick?: ApiPick | null;
  previous_pick?: ApiPick | null;
  timer_enabled?: boolean;
  seconds_remaining?: number | null;
  draft_counter: number;
}

export interface ApiPickSearch {
  draft_id: number;
  keywords: string | null;
  team: string | null;
  position: string | null;
  sort: string;
  player_results: ApiPick[];
}

export interface ApiCurrentPick extends ApiResponse {
  pick: ApiPick;
  teams: ApiNameMap;
  historical_teams: ApiNameMap;
  positions: ApiNameMap;
  last_5_picks: ApiPick[];
  next_5_picks: ApiPick[];
}

export interface ApiAddPickResponse extends ApiResponse {
  pick: ApiPick;
  next_pick: ApiPick | null;
  draft_is_complete: boolean;
  last_5_picks: ApiPick[];
  next_5_picks: ApiPick[];
  draft_statistics?: ApiDraftStats | null;
}

export interface ApiPickResponse extends ApiResponse {
  pick: ApiPick;
}

export interface ApiLastFivePicks extends ApiResponse {
  draft_rounds: number;
  last_5_picks: ApiPick[];
}

export interface ApiRoundPicks extends ApiResponse {
  round: number;
  round_picks: ApiPick[];
}

export interface ApiAlreadyDrafted extends ApiResponse {
  matches: ApiPick[];
  possibleMatchExists: boolean;
}

export interface ApiTimeRemaining extends ApiResponse {
  timer_enabled: boolean;
  seconds_remaining?: number;
}

export interface ApiTradeAsset {
  tradeasset_id: number;
  trade_id: number;
  oldmanager_id: number;
  newmanager_id: number;
  player: ApiPick;
  oldmanager: ApiManager;
  newmanager: ApiManager;
  /** 1 when the Pick was a Selected Pick at the time of the Trade */
  was_drafted: number | boolean;
  player_id: number;
}

export interface ApiTrade {
  /** A string in `/draft/{id}/trades` */
  trade_id: ApiNumeric;
  draft_id: number;
  manager1_id: number;
  manager2_id: number;
  manager1: ApiManager;
  manager2: ApiManager;
  trade_round: number;
  /** "2026-12-15 23:15:41 UTC" */
  trade_time: string;
  trade_assets: ApiTradeAsset[];
}

export interface ApiTradeRequest {
  manager1_id: number;
  manager2_id: number;
  /** The `player_id` of each Pick in the Trade */
  trade_assets: number[];
}

export interface ApiTradeResponse extends ApiResponse {
  trade: ApiTrade;
}

export interface ApiManagerAssets extends ApiResponse {
  manager_id: number;
  assets: ApiPick[];
}

export interface ApiRoundTime {
  round_time_id: number;
  draft_id: number;
  /** 1 for the one time of every Round */
  is_static_time: number | boolean;
  draft_round: number | null;
  round_time_seconds: number;
}

export interface ApiRoundTimesRequest {
  isRoundTimesEnabled: boolean;
  roundTimes: { is_static_time: boolean; draft_round: number | null; round_time_seconds: number }[];
}

export interface ApiRoundTimesResponse extends ApiResponse {
  roundTimes: ApiRoundTime[];
}

export interface ApiDraftStats {
  draft_stat_id: number;
  /** A string in the answer of `POST /admin/draft/{id}/stats` */
  draft_id: ApiNumeric;
  drafting_time_seconds: number;
  longest_avg_pick_manager_name: string | null;
  longest_avg_pick_seconds: number;
  shortest_avg_pick_manager_name: string | null;
  shortest_avg_pick_seconds: number;
  longest_single_pick_manager_name: string | null;
  longest_single_pick_seconds: number;
  shortest_single_pick_manager_name: string | null;
  shortest_single_pick_seconds: number;
  average_pick_seconds: number;
  longest_round: number;
  longest_round_seconds: number;
  shortest_round: number;
  shortest_round_seconds: number;
  average_round_seconds: number;
  most_drafted_team: string;
  most_drafted_team_count: number;
  least_drafted_team: string;
  least_drafted_team_count: number;
  most_drafted_position: string;
  most_drafted_position_count: number;
  least_drafted_position: string;
  least_drafted_position_count: number;
}

export interface ApiDraftStatsResponse extends ApiResponse {
  draft_statistics: ApiDraftStats | null;
}

export interface ApiDepthChartPosition {
  id: number;
  draft_id: number;
  position: string;
  slots: number;
  display_order: number;
}

/** One position of a Manager's Depth Chart. The first has no ID: it holds the unassigned Picks. */
export interface ApiManagerDepthChartPosition {
  depth_chart_position_id: number | null;
  position: string;
  slots: number | null;
  picks: ApiPick[];
}

export interface ApiManagerDepthChart extends ApiResponse {
  manager_id: number;
  depthChartPositions: ApiManagerDepthChartPosition[];
}

export interface ApiPositions extends ApiResponse {
  positions: ApiNameMap;
}

export interface ApiProPlayer {
  pro_player_id: number;
  league: string;
  first_name: string;
  last_name: string;
  position: string;
  team: string;
}

export interface ApiProPlayers extends ApiResponse {
  players: ApiProPlayer[];
}

/** `/login`, `/me`, and the routes that start a login session after an emailed link. */
export interface ApiAuthResponse extends ApiResponse {
  name: string;
  is_admin: boolean;
}

export interface ApiMe extends ApiAuthResponse {
  /** Each role the user has, with the roles that they include: an Admin also has ROLE_COMMISH */
  roles: string[];
}

export interface ApiLoginRequest {
  _email: string;
  _password: string;
}

export interface ApiRegisterRequest {
  _email: string;
  _name: string;
  _password: string;
  _confirmPassword: string;
  _recaptcha: string;
}

export interface ApiEmailVerificationRequest {
  _email: string;
  _emailVerificationKey: string;
}

export interface ApiLostPasswordRequest {
  _email: string;
  _recaptcha: string;
}

export interface ApiResetPasswordRequest {
  _email: string;
  _resetKey: string;
  _password: string;
  _confirmPassword: string;
}

export interface ApiProfile {
  id: number;
  email: string;
  name: string;
}

export interface ApiProfileRequest {
  _email: string;
  _name: string;
  _password: string;
  _newPassword: string;
  _newConfirmedPassword: string;
}

export interface ApiProfileResponse extends ApiResponse {
  /** True when the change ends the login session, for example a new email that is Email Unverified */
  invalidateLogin?: boolean;
  sendEmail?: boolean;
}

export interface ApiInviteRequest {
  email: string;
  name: string;
  message: string;
}

export interface ApiCommissioner {
  id: number;
  name: string;
}

export interface ApiCommissionerSearch extends ApiResponse {
  commissioners: ApiCommissioner[];
}

export interface ApiCommissionerResponse extends ApiResponse {
  commissioner: ApiCommissioner;
}

/** A row of `/admin/users`. */
export interface ApiUser {
  id: number;
  enabled: number;
  emailVerified: number;
  email: string;
  name: string;
  /** Comma-separated, for example "ROLE_COMMISH,ROLE_ADMIN" */
  roles: string;
  creationTime: string;
}

export interface ApiUsers extends ApiResponse {
  users: ApiUser[];
  /** Each role and its display name */
  roles: ApiNameMap;
}

export interface ApiUserUpdateRequest {
  email: string;
  name: string;
  /** A list or a comma-separated string: the API takes both */
  roles: string[];
  enabled: boolean;
}
