import type {
  ApiDraft,
  ApiDraftData,
  ApiLockedDraft,
  ApiManager,
  ApiPick,
  ApiTrade,
} from './api-types';
import {
  toDraftFilterOptions,
  toDraftRequest,
  toLeagueData,
  toPick,
  toPickUpdates,
  toRoundTime,
  toTrade,
  toUser,
  toViewedDraft,
} from './mapping';

// Copied from a `/draft/{id}` answer of the E2E stack
const inProgressDraft: ApiDraft = {
  draft_id: 335,
  commish_id: 409,
  draft_name: 'Draft e80b232d',
  draft_sport: 'NFL',
  draft_status: 'in_progress',
  draft_style: 'serpentine',
  draft_rounds: 2,
  draft_counter: 2,
  draft_start_time: '2026-12-15 23:15:41 UTC',
  draft_end_time: null,
  draft_stats_generated: null,
  draft_current_round: 1,
  draft_current_pick: 2,
  nfl_extended: 0,
  using_depth_charts: true,
  draft_create_time: '2026-12-15 23:10:00 UTC',
  commish_name: 'Commissioner cca8fba4',
  setting_up: false,
  in_progress: true,
  complete: false,
  display_status: 'In Progress',
  draft_visible: true,
  commish_editable: true,
  is_locked: false,
};

describe('toViewedDraft', () => {
  it('maps a Draft that the viewer may see to the glossary terms', () => {
    expect(toViewedDraft(inProgressDraft)).toEqual({
      locked: false,
      id: 335,
      name: 'Draft e80b232d',
      commissioner: { id: 409, name: 'Commissioner cca8fba4' },
      league: 'NFL',
      status: 'In Progress',
      statusText: 'In Progress',
      style: 'Serpentine',
      rounds: 2,
      counter: 2,
      currentRound: 1,
      currentPick: 2,
      usesDepthCharts: true,
      hasDraftPassword: false,
      editableByViewer: true,
      createTime: new Date('2026-12-15T23:10:00Z'),
      startTime: new Date('2026-12-15T23:15:41Z'),
      endTime: null,
      statsGeneratedTime: null,
    });
  });
});

describe('toDraftFilterOptions', () => {
  it('lists the Leagues and the Draft statuses with the text of the API', () => {
    expect(
      toDraftFilterOptions({
        success: true,
        errors: [],
        sports: { NFL: 'NFL', MLB: 'MLB' },
        statuses: { undrafted: 'Setting Up', in_progress: 'In Progress', complete: 'Completed' },
      }),
    ).toEqual({
      leagues: ['NFL', 'MLB'],
      statuses: [
        { status: 'Setting Up', text: 'Setting Up' },
        { status: 'In Progress', text: 'In Progress' },
        { status: 'Complete', text: 'Completed' },
      ],
    });
  });
});

describe('toViewedDraft of a Draft that a Draft Password hides', () => {
  // The API blanks the hidden fields of such a Draft: it is only the name and the Commissioner
  const lockedDraft = {
    draft_id: 337,
    commish_id: 409,
    commish_name: 'Ann',
    draft_name: 'Secret League',
    draft_sport: '',
    draft_status: 'locked',
    draft_style: '',
    draft_rounds: '',
    draft_counter: '',
    draft_start_time: null,
    draft_end_time: null,
    draft_stats_generated: '',
    draft_current_round: '',
    draft_current_pick: '',
    nfl_extended: null,
    using_depth_charts: null,
    draft_create_time: '',
    setting_up: '',
    in_progress: '',
    complete: '',
    display_status: 'Locked',
    draft_visible: false,
    commish_editable: false,
    is_locked: true,
  } as unknown as ApiLockedDraft;

  it('keeps only the name and the Commissioner', () => {
    expect(toViewedDraft(lockedDraft)).toEqual({
      locked: true,
      id: 337,
      name: 'Secret League',
      commissioner: { id: 409, name: 'Ann' },
    });
  });
});

describe('toPick', () => {
  // Copied from `/draft/{id}/picks` answers of the E2E stack
  const selectedPick: ApiPick = {
    player_id: 855,
    manager_id: 505,
    draft_id: 335,
    first_name: 'Davante',
    last_name: 'Adams',
    team: 'GNB',
    position: 'WR',
    player_counter: 2,
    pick_time: '2026-12-15 23:15:41',
    pick_duration: 0,
    player_round: 1,
    player_pick: 1,
    depth_chart_position_id: null,
    position_eligibility: null,
    manager_name: 'Bob',
    selected: true,
    on_the_clock: false,
  };
  const unselectedPick: ApiPick = {
    player_id: 858,
    manager_id: 504,
    draft_id: 335,
    first_name: null,
    last_name: null,
    team: null,
    position: null,
    player_counter: null,
    pick_time: null,
    pick_duration: null,
    player_round: 2,
    player_pick: 4,
    depth_chart_position_id: null,
    position_eligibility: null,
    selected: false,
  };

  it('maps a Selected Pick with its player', () => {
    expect(toPick(selectedPick)).toEqual({
      id: 855,
      draftId: 335,
      managerId: 505,
      managerName: 'Bob',
      round: 1,
      number: 1,
      player: { firstName: 'Davante', lastName: 'Adams', team: 'GNB', position: 'WR' },
      pickTime: new Date('2026-12-15T23:15:41Z'),
      duration: 0,
      counter: 2,
      depthChartPositionId: null,
      isCurrent: false,
    });
  });

  it('maps an Unselected Pick without a player, and without the Manager name that some routes leave out', () => {
    expect(toPick(unselectedPick)).toEqual({
      id: 858,
      draftId: 335,
      managerId: 504,
      managerName: null,
      round: 2,
      number: 4,
      player: null,
      pickTime: null,
      duration: null,
      counter: null,
      depthChartPositionId: null,
      isCurrent: false,
    });
  });
});

describe('toTrade', () => {
  const ann: ApiManager = { manager_id: 504, draft_id: 335, manager_name: 'Ann', draft_order: 1 };
  const bob: ApiManager = { manager_id: 505, draft_id: 335, manager_name: 'Bob', draft_order: 2 };
  const tradedPick: ApiPick = {
    player_id: 855,
    manager_id: 505,
    draft_id: 335,
    first_name: 'Davante',
    last_name: 'Adams',
    team: 'GNB',
    position: 'WR',
    player_counter: 2,
    pick_time: '2026-12-15 23:15:41',
    pick_duration: 0,
    player_round: 1,
    player_pick: 1,
    depth_chart_position_id: null,
    position_eligibility: null,
    manager_name: 'Bob',
    selected: true,
  };
  // Copied from a `/draft/{id}/trades` answer of the E2E stack: the ID of the Trade is a string there
  const trade: ApiTrade = {
    trade_id: '10',
    draft_id: 335,
    manager1_id: 504,
    manager2_id: 505,
    manager1: ann,
    manager2: bob,
    trade_round: 1,
    trade_time: '2026-12-15 23:15:41 UTC',
    trade_assets: [
      {
        tradeasset_id: 15,
        trade_id: 10,
        oldmanager_id: 504,
        newmanager_id: 505,
        player: tradedPick,
        oldmanager: ann,
        newmanager: bob,
        was_drafted: 1,
        player_id: 855,
      },
    ],
  };

  it('maps the Managers, the round, and each Trade Asset with its giver and receiver', () => {
    const annManager = { id: 504, draftId: 335, name: 'Ann', draftOrder: 1 };
    const bobManager = { id: 505, draftId: 335, name: 'Bob', draftOrder: 2 };

    expect(toTrade(trade)).toEqual({
      id: 10,
      draftId: 335,
      manager1: annManager,
      manager2: bobManager,
      round: 1,
      time: new Date('2026-12-15T23:15:41Z'),
      assets: [
        {
          id: 15,
          pick: toPick(tradedPick),
          giver: annManager,
          receiver: bobManager,
          wasSelected: true,
        },
      ],
    });
  });
});

describe('toDraftRequest', () => {
  it('names the League "sport" and sends the Draft Style in lower case, as the API expects', () => {
    expect(
      toDraftRequest({
        name: 'Office League',
        league: 'NHL',
        style: 'Standard',
        rounds: 12,
        draftPassword: null,
        usesDepthCharts: true,
        depthChartPositions: [{ position: 'C', slots: 2 }],
      }),
    ).toEqual({
      name: 'Office League',
      sport: 'NHL',
      style: 'standard',
      rounds: 12,
      password: null,
      using_depth_charts: true,
      depthChartPositions: [{ position: 'C', slots: 2 }],
    });
  });
});

describe('toUser', () => {
  it('splits the roles and makes the flags booleans', () => {
    expect(
      toUser({
        id: 1,
        enabled: 1,
        emailVerified: 0,
        email: 'first-admin@e2e.example',
        name: 'First Admin',
        roles: 'ROLE_COMMISH,ROLE_ADMIN',
        creationTime: '2026-12-15 01:00:37',
      }),
    ).toEqual({
      id: 1,
      name: 'First Admin',
      email: 'first-admin@e2e.example',
      enabled: true,
      emailVerified: false,
      roles: ['ROLE_COMMISH', 'ROLE_ADMIN'],
      creationTime: new Date('2026-12-15T01:00:37Z'),
    });
  });
});

describe('toRoundTime', () => {
  it.each([
    { kind: 'the one time of every Round', isStatic: 1, apiRound: 1, round: null, seconds: 60 },
    { kind: 'the time of one Round', isStatic: 0, apiRound: 3, round: 3, seconds: 90 },
  ])('maps $kind', ({ isStatic, apiRound, round, seconds }) => {
    const roundTime = {
      round_time_id: 16,
      draft_id: 335,
      is_static_time: isStatic,
      draft_round: apiRound,
      round_time_seconds: seconds,
    };

    expect(toRoundTime(roundTime)).toEqual({ round, seconds });
  });
});

describe('toPickUpdates', () => {
  it('reports nothing changed when the API sends the counter only', () => {
    expect(toPickUpdates({ success: true, errors: [], draft_counter: 2 })).toBeNull();
  });
});

describe('toLeagueData', () => {
  it('keys the names of the Draft Styles by the Draft Styles of the client', () => {
    const data = {
      styles: { standard: 'Standard Draft', serpentine: 'Serpentine Draft' },
    } as unknown as ApiDraftData;

    expect(toLeagueData(data).styles).toEqual({
      Standard: 'Standard Draft',
      Serpentine: 'Serpentine Draft',
    });
  });
});
