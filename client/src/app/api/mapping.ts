import type {
  DepthChartPosition,
  Draft,
  DraftFilterOptions,
  DraftIdentity,
  DraftSettings,
  DraftStats,
  DraftStatus,
  DraftStyle,
  EditableDraft,
  League,
  LeagueData,
  NewDraftDefaults,
  RoundTime,
  StyleNames,
  ViewedDraft,
} from '../domain/draft';
import type {
  AddedPick,
  Manager,
  ManagerDepthChartPosition,
  Pick,
  PickEntryState,
  PickPlayer,
  PickUpdates,
  ProPlayer,
} from '../domain/pick';
import type {
  DepthChartPositionId,
  DraftId,
  ManagerId,
  PickId,
  ProPlayerId,
  TradeAssetId,
  TradeId,
  UserId,
} from '../domain/ids';
import type { Trade } from '../domain/trade';
import type { Commissioner, SessionUser, User, UserProfile } from '../domain/user';
import type {
  ApiAddPickResponse,
  ApiAdminDraft,
  ApiAuthResponse,
  ApiCommissioner,
  ApiCommishDraft,
  ApiCurrentPick,
  ApiDepthChartPosition,
  ApiManagerDepthChartPosition,
  ApiDraft,
  ApiDraftCreateDefaults,
  ApiDraftData,
  ApiDraftOptions,
  ApiDraftRequest,
  ApiDraftStats,
  ApiDraftStatus,
  ApiDraftStyle,
  ApiManager,
  ApiNameMap,
  ApiNumeric,
  ApiPick,
  ApiPickRequest,
  ApiProfile,
  ApiProPlayer,
  ApiRoundTime,
  ApiRoundTimesRequest,
  ApiTrade,
  ApiUpdatedPicks,
  ApiUser,
  ApiViewedDraft,
} from './api-types';

// The API's IDs, as the typed IDs of the client. Some routes send an ID as a string.
export const toDraftId = (id: ApiNumeric) => Number(id) as DraftId;
const toManagerId = (id: ApiNumeric) => Number(id) as ManagerId;
const toPickId = (id: ApiNumeric) => Number(id) as PickId;
const toTradeAssetId = (id: ApiNumeric) => Number(id) as TradeAssetId;
const toProPlayerId = (id: ApiNumeric) => Number(id) as ProPlayerId;
const toTradeId = (id: ApiNumeric) => Number(id) as TradeId;
const toUserId = (id: ApiNumeric) => Number(id) as UserId;
const toPositionId = (id: ApiNumeric) => Number(id) as DepthChartPositionId;
const toOptionalPositionId = (id: ApiNumeric | null) => (id === null ? null : toPositionId(id));

const DRAFT_STATUSES: Record<ApiDraftStatus, DraftStatus> = {
  undrafted: 'Setting Up',
  in_progress: 'In Progress',
  complete: 'Complete',
};

function invert<From extends string, To extends string>(map: Record<From, To>): Record<To, From> {
  return Object.fromEntries(Object.entries(map).map(([from, to]) => [to, from])) as Record<
    To,
    From
  >;
}

const DRAFT_STYLES: Record<ApiDraftStyle, DraftStyle> = {
  standard: 'Standard',
  serpentine: 'Serpentine',
};

const API_DRAFT_STYLES = invert(DRAFT_STYLES);

/** The API keys the names of the Draft Styles by its own values */
const toStyleNames = (names: ApiNameMap) =>
  Object.fromEntries(
    Object.entries(names).map(([style, name]) => [DRAFT_STYLES[style as ApiDraftStyle], name]),
  ) as StyleNames;

const API_DRAFT_STATUSES = invert(DRAFT_STATUSES);

// The API stores only the Leagues of its own list, so the client takes its word for it
const toLeague = (sport: string): League => sport as League;

/** The API stores every time in UTC. Some routes add " UTC" to it and others do not. */
export function toTime(value: string): Date {
  return new Date(`${value.replace(/ UTC$/, '').replace(' ', 'T')}Z`);
}

function toOptionalTime(value: string | null): Date | null {
  return value ? toTime(value) : null;
}

function toDraftIdentity(draft: ApiViewedDraft): DraftIdentity {
  return {
    id: toDraftId(draft.draft_id),
    name: draft.draft_name,
    commissioner: { id: toUserId(draft.commish_id), name: draft.commish_name ?? '' },
  };
}

function toDraft(draft: ApiDraft): Draft {
  return {
    locked: false,
    ...toDraftIdentity(draft),
    league: toLeague(draft.draft_sport),
    status: DRAFT_STATUSES[draft.draft_status],
    statusText: draft.display_status,
    style: DRAFT_STYLES[draft.draft_style],
    rounds: draft.draft_rounds,
    counter: draft.draft_counter,
    currentRound: draft.draft_current_round,
    currentPick: draft.draft_current_pick,
    usesDepthCharts: Boolean(draft.using_depth_charts),
    hasDraftPassword: !draft.draft_visible,
    editableByViewer: draft.commish_editable,
    createTime: toTime(draft.draft_create_time),
    startTime: toOptionalTime(draft.draft_start_time),
    endTime: toOptionalTime(draft.draft_end_time),
    statsGeneratedTime: toOptionalTime(draft.draft_stats_generated),
  };
}

export function toDraftFilterOptions(options: ApiDraftOptions): DraftFilterOptions {
  return {
    leagues: Object.keys(options.sports).map(toLeague),
    statuses: Object.entries(options.statuses).map(([status, text]) => ({
      status: DRAFT_STATUSES[status as ApiDraftStatus],
      text,
    })),
  };
}

export function toViewedDraft(draft: ApiViewedDraft): ViewedDraft {
  if (draft.is_locked) {
    return {
      locked: true,
      ...toDraftIdentity(draft),
    };
  }

  return toDraft(draft);
}

export function toViewedDrafts(drafts: ApiViewedDraft[]): ViewedDraft[] {
  return drafts.map(toViewedDraft);
}

export function toPick(pick: ApiPick): Pick {
  return {
    id: toPickId(pick.player_id),
    draftId: toDraftId(pick.draft_id),
    managerId: toManagerId(pick.manager_id),
    managerName: pick.manager_name ?? null,
    round: pick.player_round,
    number: pick.player_pick,
    player: pick.selected
      ? {
          firstName: pick.first_name ?? '',
          lastName: pick.last_name ?? '',
          team: pick.team ?? '',
          position: pick.position ?? '',
        }
      : null,
    pickTime: toOptionalTime(pick.pick_time),
    duration: pick.pick_duration,
    counter: pick.player_counter,
    depthChartPositionId: toOptionalPositionId(pick.depth_chart_position_id),
    isCurrent: pick.on_the_clock ?? false,
  };
}

export function toPicks(picks: ApiPick[]): Pick[] {
  return picks.map(toPick);
}

export function toManager(manager: ApiManager): Manager {
  return {
    id: toManagerId(manager.manager_id),
    draftId: toDraftId(manager.draft_id),
    name: manager.manager_name,
    draftOrder: manager.draft_order,
  };
}

export function toManagers(managers: ApiManager[]): Manager[] {
  return managers.map(toManager);
}

export function toTrade(trade: ApiTrade): Trade {
  return {
    id: toTradeId(trade.trade_id),
    draftId: toDraftId(trade.draft_id),
    manager1: toManager(trade.manager1),
    manager2: toManager(trade.manager2),
    round: trade.trade_round,
    time: toTime(trade.trade_time),
    assets: trade.trade_assets.map((asset) => ({
      id: toTradeAssetId(asset.tradeasset_id),
      pick: toPick(asset.player),
      giver: toManager(asset.oldmanager),
      receiver: toManager(asset.newmanager),
      wasSelected: Boolean(asset.was_drafted),
    })),
  };
}

export function toApiDraftStatus(status: DraftStatus): ApiDraftStatus {
  return API_DRAFT_STATUSES[status];
}

/** `/admin/drafts` leaves out the viewer fields. Only an Admin reads it, who may edit each Draft. */
export function toAdminDraft(draft: ApiAdminDraft): Draft {
  return toDraft({
    ...draft,
    draft_visible: !draft.draft_password,
    commish_editable: true,
    is_locked: false,
  });
}

export function toEditableDraft(draft: ApiCommishDraft): EditableDraft {
  return {
    id: toDraftId(draft.draft_id),
    status: DRAFT_STATUSES[draft.draft_status],
    settings: {
      name: draft.draft_name,
      league: toLeague(draft.draft_sport),
      style: DRAFT_STYLES[draft.draft_style],
      rounds: draft.draft_rounds,
      draftPassword: draft.draft_password,
      usesDepthCharts: draft.using_depth_charts,
      depthChartPositions: draft.depthChartPositions.map(({ position, slots }) => ({
        position,
        slots,
      })),
    },
    leagues: draft.sports,
    styles: toStyleNames(draft.styles),
    statuses: draft.statuses,
  };
}

export function toDraftRequest(settings: DraftSettings): ApiDraftRequest {
  return {
    name: settings.name,
    sport: settings.league,
    style: API_DRAFT_STYLES[settings.style],
    rounds: settings.rounds,
    password: settings.draftPassword,
    using_depth_charts: settings.usesDepthCharts,
    depthChartPositions: settings.depthChartPositions,
  };
}

export function toUser(user: ApiUser): User {
  return {
    id: toUserId(user.id),
    name: user.name,
    email: user.email,
    enabled: Boolean(user.enabled),
    emailVerified: Boolean(user.emailVerified),
    roles: user.roles.split(',').filter((role) => role !== ''),
    creationTime: toTime(user.creationTime),
  };
}

export function toRoundTime(roundTime: ApiRoundTime): RoundTime {
  return {
    round: roundTime.is_static_time ? null : roundTime.draft_round,
    seconds: roundTime.round_time_seconds,
  };
}

/** No Round Times turns the Pick Timer off. */
export function toRoundTimesRequest(roundTimes: RoundTime[]): ApiRoundTimesRequest {
  return {
    isRoundTimesEnabled: roundTimes.length > 0,
    roundTimes: roundTimes.map((roundTime) => ({
      is_static_time: roundTime.round === null,
      draft_round: roundTime.round,
      round_time_seconds: roundTime.seconds,
    })),
  };
}

export function toDepthChartPosition(position: ApiDepthChartPosition): DepthChartPosition {
  return {
    id: toPositionId(position.id),
    draftId: toDraftId(position.draft_id),
    position: position.position,
    slots: position.slots,
    displayOrder: position.display_order,
  };
}

export function toLeagueData(data: ApiDraftData): LeagueData {
  return {
    leagues: data.sports,
    styles: toStyleNames(data.styles),
    statuses: data.statuses,
    teams: data.teams,
    historicalTeams: data.historical_teams,
    positions: data.positions,
    depthChartPositions: (data.depthChartPositions ?? []).map(toDepthChartPosition),
  };
}

export function toManagerDepthChartPosition(
  slot: ApiManagerDepthChartPosition,
): ManagerDepthChartPosition {
  return {
    positionId: toOptionalPositionId(slot.depth_chart_position_id),
    position: slot.position,
    slots: slot.slots,
    picks: slot.picks.map(toPick),
  };
}

/** Null when no Pick changed. */
export function toPickUpdates(updates: ApiUpdatedPicks): PickUpdates | null {
  if (!updates.updated_picks) {
    return null;
  }

  return {
    changedPicks: updates.updated_picks.map(toPick),
    currentPick: updates.current_pick ? toPick(updates.current_pick) : null,
    previousPick: updates.previous_pick ? toPick(updates.previous_pick) : null,
    secondsRemaining: updates.timer_enabled ? (updates.seconds_remaining ?? null) : null,
    counter: updates.draft_counter,
  };
}

export function toPickEntryState(state: ApiCurrentPick): PickEntryState {
  return {
    currentPick: toPick(state.pick),
    teams: state.teams,
    historicalTeams: state.historical_teams,
    positions: state.positions,
    lastPicks: state.last_5_picks.map(toPick),
    nextPicks: state.next_5_picks.map(toPick),
  };
}

export function toProPlayer(player: ApiProPlayer): ProPlayer {
  return {
    id: toProPlayerId(player.pro_player_id),
    league: toLeague(player.league),
    firstName: player.first_name,
    lastName: player.last_name,
    team: player.team,
    position: player.position,
  };
}

export function toDraftStats(stats: ApiDraftStats): DraftStats {
  return {
    draftId: toDraftId(stats.draft_id),
    draftingSeconds: stats.drafting_time_seconds,
    longestAveragePick: {
      managerName: stats.longest_avg_pick_manager_name,
      seconds: stats.longest_avg_pick_seconds,
    },
    shortestAveragePick: {
      managerName: stats.shortest_avg_pick_manager_name,
      seconds: stats.shortest_avg_pick_seconds,
    },
    longestSinglePick: {
      managerName: stats.longest_single_pick_manager_name,
      seconds: stats.longest_single_pick_seconds,
    },
    shortestSinglePick: {
      managerName: stats.shortest_single_pick_manager_name,
      seconds: stats.shortest_single_pick_seconds,
    },
    averagePickSeconds: stats.average_pick_seconds,
    longestRound: { round: stats.longest_round, seconds: stats.longest_round_seconds },
    shortestRound: { round: stats.shortest_round, seconds: stats.shortest_round_seconds },
    averageRoundSeconds: stats.average_round_seconds,
    mostDraftedTeam: { name: stats.most_drafted_team, count: stats.most_drafted_team_count },
    leastDraftedTeam: { name: stats.least_drafted_team, count: stats.least_drafted_team_count },
    mostDraftedPosition: {
      name: stats.most_drafted_position,
      count: stats.most_drafted_position_count,
    },
    leastDraftedPosition: {
      name: stats.least_drafted_position,
      count: stats.least_drafted_position_count,
    },
  };
}

export function toSessionUser(response: ApiAuthResponse): SessionUser {
  return { name: response.name, isAdmin: response.is_admin };
}

export function toPickRequest(player: PickPlayer): ApiPickRequest {
  return {
    first_name: player.firstName,
    last_name: player.lastName,
    team: player.team,
    position: player.position,
  };
}

export function toNewDraftDefaults(defaults: ApiDraftCreateDefaults): NewDraftDefaults {
  return {
    league: toLeague(defaults.draft_sport),
    style: DRAFT_STYLES[defaults.draft_style],
    leagues: defaults.sports,
    styles: toStyleNames(defaults.styles),
  };
}

export function toAddedPick(response: ApiAddPickResponse): AddedPick {
  return {
    pick: toPick(response.pick),
    nextPick: response.next_pick ? toPick(response.next_pick) : null,
    draftComplete: Boolean(response.draft_is_complete),
    lastPicks: toPicks(response.last_5_picks),
    nextPicks: toPicks(response.next_5_picks),
  };
}

export function toCommissioner(commissioner: ApiCommissioner): Commissioner {
  return { id: toUserId(commissioner.id), name: commissioner.name };
}

export function toUserProfile(profile: ApiProfile): UserProfile {
  return { id: toUserId(profile.id), email: profile.email, name: profile.name };
}
