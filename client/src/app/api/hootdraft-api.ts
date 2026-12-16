import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';
import type {
  Draft,
  DraftSettings,
  DraftStats,
  DraftStatus,
  EditableDraft,
  League,
  LeagueData,
  NameMap,
  NewDraftDefaults,
  RoundTime,
  ViewedDraft,
} from '../domain/draft';
import type {
  AddedPick,
  DepthChartSlot,
  Manager,
  Pick,
  PickEntryState,
  PickPlayer,
  PickUpdates,
  PlayerName,
  ProPlayer,
} from '../domain/pick';
import type { Trade } from '../domain/trade';
import type { DepthChartPositionId, DraftId, ManagerId, PickId, UserId } from '../domain/ids';
import type {
  Commissioner,
  Credentials,
  EmailedKey,
  SessionUser,
  User,
  UserProfile,
} from '../domain/user';
import type * as api from './api-types';
import {
  toAddedPick,
  toCommissioner,
  toAdminDraft,
  toApiDraftStatus,
  toDepthChartSlot,
  toDraftRequest,
  toDraftStats,
  toEditableDraft,
  toLeagueData,
  toManager,
  toNewDraftDefaults,
  toPick,
  toPickEntryState,
  toPickRequest,
  toPicks,
  toPickUpdates,
  toProPlayer,
  toRoundTime,
  toRoundTimesRequest,
  toSessionUser,
  toTrade,
  toUser,
  toUserProfile,
  toViewedDraft,
} from './mapping';

/** The API answers below `/api/`, on the host that serves the client. */
export const API_BASE = 'api/';

export interface PickSearchCriteria {
  keywords?: string;
  team?: string;
  position?: string;
  /** The API sorts by "DESC" when it is missing. */
  sort?: 'ASC' | 'DESC';
}

export interface ProPlayerCriteria {
  firstName?: string;
  lastName?: string;
  team?: string;
  position?: string;
}

const toVoid = map((): void => undefined);

const selectedOrAll = (selectedOnly: boolean) => (selectedOnly ? 'selected' : 'all');

/**
 * One typed function for each API route that the client uses. Each takes and returns the client types of
 * src/app/domain/, so the API's own names stay in this folder. A refused or failed request errors with the
 * HttpErrorResponse: apiErrorMessage() gives its text.
 */
@Injectable({ providedIn: 'root' })
export class HootDraftApi {
  private readonly http = inject(HttpClient);

  private get<T>(path: string, params?: Record<string, string | number | boolean>): Observable<T> {
    return this.http.get<T>(API_BASE + path, {
      params: params && new HttpParams({ fromObject: params }),
    });
  }

  private post<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.post<T>(API_BASE + path, body);
  }

  private put<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.put<T>(API_BASE + path, body);
  }

  private delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(API_BASE + path);
  }

  me(): Observable<SessionUser> {
    return this.get<api.ApiMe>('me').pipe(map(toSessionUser));
  }

  logIn(credentials: Credentials): Observable<SessionUser> {
    const body: api.ApiLoginRequest = {
      _email: credentials.email,
      _password: credentials.password,
    };

    return this.post<api.ApiAuthResponse>('login', body).pipe(map(toSessionUser));
  }

  logOut(): Observable<void> {
    return this.post<unknown>('logout').pipe(toVoid);
  }

  register(account: {
    email: string;
    name: string;
    password: string;
    recaptcha: string;
  }): Observable<void> {
    const body: api.ApiRegisterRequest = {
      _email: account.email,
      _name: account.name,
      _password: account.password,
      _confirmPassword: account.password,
      _recaptcha: account.recaptcha,
    };

    return this.post<api.ApiResponse>('register', body).pipe(toVoid);
  }

  /** Follows the emailed link of a new account. The API starts a login session. */
  submitEmailVerificationKey(link: EmailedKey): Observable<SessionUser> {
    const body: api.ApiEmailVerificationRequest = {
      _email: link.email,
      _emailVerificationKey: link.key,
    };

    return this.post<api.ApiAuthResponse>('emailVerification', body).pipe(map(toSessionUser));
  }

  requestReset(request: { email: string; recaptcha: string }): Observable<void> {
    const body: api.ApiLostPasswordRequest = {
      _email: request.email,
      _recaptcha: request.recaptcha,
    };

    return this.post<api.ApiResponse>('lostPassword', body).pipe(toVoid);
  }

  checkResetKey(link: EmailedKey): Observable<void> {
    return this.get<api.ApiResponse>('checkResetKey', {
      _email: link.email,
      _resetKey: link.key,
    }).pipe(toVoid);
  }

  /** Sets a new password with a Reset Key. The API starts a login session. */
  reset(link: EmailedKey, password: string): Observable<SessionUser> {
    const body: api.ApiResetPasswordRequest = {
      _email: link.email,
      _resetKey: link.key,
      _password: password,
      _confirmPassword: password,
    };

    return this.post<api.ApiAuthResponse>('resetPassword', body).pipe(map(toSessionUser));
  }

  profile(): Observable<UserProfile> {
    return this.get<api.ApiProfile>('commish/profile').pipe(map(toUserProfile));
  }

  /** True in the answer when the change ends the login session, for a new email that is Email Unverified. */
  updateProfile(change: {
    email: string;
    name: string;
    password: string;
    newPassword: string;
  }): Observable<{ endsLoginSession: boolean }> {
    const body: api.ApiProfileRequest = {
      _email: change.email,
      _name: change.name,
      _password: change.password,
      _newPassword: change.newPassword,
      _newConfirmedPassword: change.newPassword,
    };

    return this.put<api.ApiProfileResponse>('commish/profile', body).pipe(
      map((response) => ({ endsLoginSession: response.invalidateLogin === true })),
    );
  }

  invite(invitation: { email: string; name: string; message: string }): Observable<void> {
    const body: api.ApiInviteRequest = invitation;

    return this.post<api.ApiResponse>('commish/user/invite', body).pipe(toVoid);
  }

  drafts(): Observable<ViewedDraft[]> {
    return this.get<api.ApiViewedDraft[]>('drafts').pipe(
      map((drafts) => drafts.map(toViewedDraft)),
    );
  }

  draftsOfCommissioner(commissionerId: UserId): Observable<ViewedDraft[]> {
    return this.get<api.ApiViewedDraft[]>(`drafts/${commissionerId}`).pipe(
      map((drafts) => drafts.map(toViewedDraft)),
    );
  }

  draft(draftId: DraftId): Observable<ViewedDraft> {
    return this.get<api.ApiViewedDraft>(`draft/${draftId}`).pipe(map(toViewedDraft));
  }

  /** The Draft with the names that its League uses. A locked Draft has none. */
  draftWithLeagueData(
    draftId: DraftId,
  ): Observable<{ draft: ViewedDraft; leagueData: LeagueData | null }> {
    return this.get<api.ApiViewedDraft & Partial<api.ApiDraftData>>(`draft/${draftId}`, {
      get_draft_data: true,
    }).pipe(
      map((response) => ({
        draft: toViewedDraft(response),
        leagueData: response.is_locked ? null : toLeagueData(response as api.ApiDraftData),
      })),
    );
  }

  draftStats(draftId: DraftId): Observable<DraftStats | null> {
    return this.get<api.ApiDraftStatsResponse>(`draft/${draftId}/stats`).pipe(
      map((response) =>
        response.draft_statistics ? toDraftStats(response.draft_statistics) : null,
      ),
    );
  }

  draftOptions(): Observable<{ leagues: NameMap; statuses: NameMap }> {
    return this.get<api.ApiDraftOptions>('draftOptions').pipe(
      map((response) => ({ leagues: response.sports, statuses: response.statuses })),
    );
  }

  searchCommissioners(searchTerm: string): Observable<Commissioner[]> {
    return this.get<api.ApiCommissionerSearch>('commissioners/search', { searchTerm }).pipe(
      map((response) => response.commissioners.map(toCommissioner)),
    );
  }

  commissioner(commissionerId: UserId): Observable<Commissioner> {
    return this.get<api.ApiCommissionerResponse>(`commissioners/${commissionerId}`).pipe(
      map((response) => toCommissioner(response.commissioner)),
    );
  }

  managers(draftId: DraftId): Observable<Manager[]> {
    return this.get<api.ApiManager[]>(`draft/${draftId}/managers`).pipe(
      map((managers) => managers.map(toManager)),
    );
  }

  depthChart(draftId: DraftId, managerId: ManagerId): Observable<DepthChartSlot[]> {
    return this.get<api.ApiManagerDepthChart>(
      `draft/${draftId}/manager/${managerId}/depth_chart`,
    ).pipe(map((response) => response.depthChartPositions.map(toDepthChartSlot)));
  }

  /** Puts a Selected Pick in a Depth Chart position of its Manager. */
  setDepthChartPosition(
    draftId: DraftId,
    pickId: PickId,
    positionId: DepthChartPositionId,
  ): Observable<Pick> {
    return this.put<api.ApiPickResponse>(
      `draft/${draftId}/pick/${pickId}/depth_chart/${positionId}`,
    ).pipe(map((response) => toPick(response.pick)));
  }

  /** Each Round's Picks, in Draft Board order. */
  draftBoard(draftId: DraftId): Observable<Pick[][]> {
    return this.get<api.ApiAllPicks>(`draft/${draftId}/picks`).pipe(
      map((response) => response.allPicks.map(toPicks)),
    );
  }

  /** The Picks that changed after the Draft's counter reached `counter`, and the Pick Timer. */
  pickUpdates(draftId: DraftId, counter: number): Observable<PickUpdates> {
    return this.get<api.ApiUpdatedPicks>(`draft/${draftId}/picks/updated`, {
      pick_counter: counter,
    }).pipe(map(toPickUpdates));
  }

  lastSelectedPicks(draftId: DraftId, amount: number): Observable<Pick[]> {
    return this.get<api.ApiPick[]>(`draft/${draftId}/picks/last`, { amount }).pipe(map(toPicks));
  }

  nextPicks(draftId: DraftId, amount: number): Observable<Pick[]> {
    return this.get<api.ApiPick[]>(`draft/${draftId}/picks/next`, { amount }).pipe(map(toPicks));
  }

  managerPicks(draftId: DraftId, managerId: ManagerId, selectedOnly: boolean): Observable<Pick[]> {
    const which = selectedOrAll(selectedOnly);

    return this.get<api.ApiPick[]>(`draft/${draftId}/manager/${managerId}/picks/${which}`).pipe(
      map(toPicks),
    );
  }

  roundPicks(
    draftId: DraftId,
    round: number,
    options: { selectedOnly: boolean; ascending: boolean },
  ): Observable<Pick[]> {
    const which = selectedOrAll(options.selectedOnly);

    return this.get<api.ApiPick[]>(`draft/${draftId}/round/${round}/picks/${which}`, {
      sort_ascending: options.ascending,
    }).pipe(map(toPicks));
  }

  searchPicks(draftId: DraftId, criteria: PickSearchCriteria): Observable<Pick[]> {
    const params = Object.fromEntries(
      Object.entries(criteria).filter(([, value]) => value !== undefined),
    );

    return this.get<api.ApiPickSearch>(`draft/${draftId}/picks/search`, params).pipe(
      map((response) => toPicks(response.player_results)),
    );
  }

  trades(draftId: DraftId): Observable<Trade[]> {
    return this.get<api.ApiTrade[]>(`draft/${draftId}/trades`).pipe(
      map((trades) => trades.map(toTrade)),
    );
  }

  /** The seconds left on the Pick Timer, or null when the Draft has no Round Times. */
  pickTimeRemaining(draftId: DraftId): Observable<number | null> {
    return this.get<api.ApiTimeRemaining>(`draft/${draftId}/timer/remaining`).pipe(
      map((response) => (response.timer_enabled ? (response.seconds_remaining ?? 0) : null)),
    );
  }

  newDraftDefaults(): Observable<NewDraftDefaults> {
    return this.get<api.ApiDraftCreateDefaults>('commish/draft/create').pipe(
      map(toNewDraftDefaults),
    );
  }

  /** The default Depth Chart positions of a League. */
  leaguePositions(league: League): Observable<NameMap> {
    return this.get<api.ApiPositions>('commish/depthchartposition/positions', {
      draft_sport: league,
    }).pipe(map((response) => response.positions));
  }

  editableDraft(draftId: DraftId): Observable<EditableDraft> {
    return this.get<api.ApiCommishDraft>(`commish/draft/${draftId}`).pipe(map(toEditableDraft));
  }

  createDraft(settings: DraftSettings): Observable<ViewedDraft> {
    return this.post<api.ApiDraftResponse>('commish/draft', toDraftRequest(settings)).pipe(
      map((response) => toViewedDraft(response.draft)),
    );
  }

  updateDraft(draftId: DraftId, settings: DraftSettings): Observable<ViewedDraft> {
    return this.put<api.ApiDraftResponse>(
      `commish/draft/${draftId}`,
      toDraftRequest(settings),
    ).pipe(map((response) => toViewedDraft(response.draft)));
  }

  setDraftStatus(draftId: DraftId, status: DraftStatus): Observable<ViewedDraft> {
    return this.put<api.ApiDraftResponse>(`commish/draft/${draftId}/status`, {
      status: toApiDraftStatus(status),
    }).pipe(map((response) => toViewedDraft(response.draft)));
  }

  deleteDraft(draftId: DraftId): Observable<void> {
    return this.delete<api.ApiResponse>(`commish/draft/${draftId}`).pipe(toVoid);
  }

  roundTimes(draftId: DraftId): Observable<RoundTime[]> {
    return this.get<api.ApiRoundTime[]>(`commish/draft/${draftId}/timers`).pipe(
      map((roundTimes) => roundTimes.map(toRoundTime)),
    );
  }

  /** Replaces the Round Times. An empty list turns the Pick Timer off. */
  setRoundTimes(draftId: DraftId, roundTimes: RoundTime[]): Observable<RoundTime[]> {
    return this.post<api.ApiRoundTimesResponse>(
      `commish/draft/${draftId}/timers`,
      toRoundTimesRequest(roundTimes),
    ).pipe(map((response) => response.roundTimes.map(toRoundTime)));
  }

  commissionerManagers(draftId: DraftId): Observable<Manager[]> {
    return this.get<api.ApiManager[]>(`commish/draft/${draftId}/managers`).pipe(
      map((managers) => managers.map(toManager)),
    );
  }

  addManager(draftId: DraftId, name: string): Observable<Manager> {
    return this.post<api.ApiManagerResponse>(`commish/draft/${draftId}/manager`, {
      manager_name: name,
    }).pipe(map((response) => toManager(response.manager)));
  }

  addManagers(draftId: DraftId, names: string[]): Observable<Manager[]> {
    const body = { managers: names.map((name) => ({ manager_name: name })) };

    return this.post<api.ApiManagersResponse>(`commish/draft/${draftId}/managers`, body).pipe(
      map((response) => response.managers.map(toManager)),
    );
  }

  /** Sets the Draft Order: the Manager IDs in their new order. */
  setDraftOrder(draftId: DraftId, managerIds: ManagerId[]): Observable<void> {
    return this.put<api.ApiResponse>(`commish/draft/${draftId}/managers/reorder`, {
      ordered_manager_ids: managerIds,
    }).pipe(toVoid);
  }

  renameManager(draftId: DraftId, managerId: ManagerId, name: string): Observable<Manager> {
    return this.put<api.ApiManagerResponse>(`commish/draft/${draftId}/manager/${managerId}`, {
      manager_name: name,
    }).pipe(map((response) => toManager(response.manager)));
  }

  /** Returns the Managers that remain. */
  deleteManager(draftId: DraftId, managerId: ManagerId): Observable<Manager[]> {
    return this.delete<api.ApiManagersResponse>(
      `commish/draft/${draftId}/manager/${managerId}`,
    ).pipe(map((response) => response.managers.map(toManager)));
  }

  /** Searches the Pro Player list by one term, or with `criteria` by each field. */
  searchProPlayers(league: League, search: string | ProPlayerCriteria): Observable<ProPlayer[]> {
    const params: Record<string, string> =
      typeof search === 'string'
        ? { league, searchTerm: search }
        : {
            league,
            first: search.firstName ?? '',
            last: search.lastName ?? '',
            team: search.team ?? '',
            position: search.position ?? '',
          };

    return this.get<api.ApiProPlayers>('commish/proplayers/search', params).pipe(
      map((response) => response.players.map(toProPlayer)),
    );
  }

  /** The Picks that a Manager can give in a Trade. */
  tradeablePicks(draftId: DraftId, managerId: ManagerId): Observable<Pick[]> {
    return this.get<api.ApiManagerAssets>(
      `commish/draft/${draftId}/manager/${managerId}/assets`,
    ).pipe(map((response) => toPicks(response.assets)));
  }

  addTrade(
    draftId: DraftId,
    trade: { manager1Id: ManagerId; manager2Id: ManagerId; pickIds: PickId[] },
  ): Observable<Trade> {
    const body: api.ApiTradeRequest = {
      manager1_id: trade.manager1Id,
      manager2_id: trade.manager2Id,
      trade_assets: trade.pickIds,
    };

    return this.post<api.ApiTradeResponse>(`commish/draft/${draftId}/trade`, body).pipe(
      map((response) => toTrade(response.trade)),
    );
  }

  pickEntryState(draftId: DraftId): Observable<PickEntryState> {
    return this.get<api.ApiCurrentPick>(`commish/draft/${draftId}/pick/current`).pipe(
      map(toPickEntryState),
    );
  }

  /** Selects the Pick. On the last Pick the Draft becomes Complete. */
  addPick(draftId: DraftId, pickId: PickId, player: PickPlayer): Observable<AddedPick> {
    return this.post<api.ApiAddPickResponse>(
      `commish/draft/${draftId}/pick/${pickId}`,
      toPickRequest(player),
    ).pipe(map(toAddedPick));
  }

  editPick(draftId: DraftId, pickId: PickId, player: PickPlayer): Observable<Pick> {
    return this.put<api.ApiPickResponse>(
      `commish/draft/${draftId}/pick/${pickId}`,
      toPickRequest(player),
    ).pipe(map((response) => toPick(response.pick)));
  }

  lastFiveSelectedPicks(draftId: DraftId): Observable<{ rounds: number; picks: Pick[] }> {
    return this.get<api.ApiLastFivePicks>(`commish/draft/${draftId}/picks/lastFive`).pipe(
      map((response) => ({ rounds: response.draft_rounds, picks: toPicks(response.last_5_picks) })),
    );
  }

  /** The Selected Picks of a Round, for the Commissioner's Pick editing. */
  selectedRoundPicks(draftId: DraftId, round: number): Observable<Pick[]> {
    return this.get<api.ApiRoundPicks>(`commish/draft/${draftId}/round/${round}/picks`).pipe(
      map((response) => toPicks(response.round_picks)),
    );
  }

  /** The Selected Picks with this player name, to warn about a duplicate. */
  selectedPicksNamed(draftId: DraftId, name: PlayerName): Observable<Pick[]> {
    return this.get<api.ApiAlreadyDrafted>(`commish/draft/${draftId}/picks/alreadyDrafted`, {
      first_name: name.firstName,
      last_name: name.lastName,
    }).pipe(map((response) => toPicks(response.matches)));
  }

  completeDraftsForAdmin(): Observable<Draft[]> {
    return this.get<api.ApiAdminDraft[]>('admin/drafts').pipe(
      map((drafts) => drafts.map(toAdminDraft)),
    );
  }

  regenerateDraftStats(draftId: DraftId): Observable<DraftStats> {
    return this.post<api.ApiDraftStats>(`admin/draft/${draftId}/stats`).pipe(map(toDraftStats));
  }

  leagues(): Observable<NameMap> {
    return this.get<api.ApiNameMap>('admin/leagues');
  }

  /** Replaces the Pro Player list of one League with a CSV file. */
  uploadProPlayers(league: League, file: File): Observable<void> {
    const body = new FormData();
    body.append('league', league);
    body.append('file', file);

    return this.post<api.ApiResponse>('admin/proplayers', body).pipe(toVoid);
  }

  users(): Observable<{ users: User[]; roles: NameMap }> {
    return this.get<api.ApiUsers>('admin/users').pipe(
      map((response) => ({ users: response.users.map(toUser), roles: response.roles })),
    );
  }

  updateUser(user: Omit<User, 'emailVerified' | 'creationTime'>): Observable<void> {
    const body: api.ApiUserUpdateRequest = {
      email: user.email,
      name: user.name,
      roles: user.roles,
      enabled: user.enabled,
    };

    return this.put<api.ApiResponse>(`admin/user/${user.id}`, body).pipe(toVoid);
  }

  deleteUser(userId: UserId): Observable<void> {
    return this.delete<api.ApiResponse>(`admin/user/${userId}`).pipe(toVoid);
  }
}
