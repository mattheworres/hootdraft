<?php
namespace HootDraft\Domain\Entities;

/**
 * Represents a HootDraft "draft" object, which is the parent object.
 *
 * A draft has many managers, and managers have many players (picks).
 * @property bool $is_locked True if the draft is locked for the current user, false if it's accessible
 * @property bool $commish_editable If current user owns the draft OR is an admin
 * @property bool $draft_visible True if the draft is publicly visible, false otherwise
 * @property string $commish_name Name of the owning commissioner. Comes as an outer join with users.
 * @property string $display_status The status as shown to the client. Decorated by DraftPresenter.
 * @property string $status_display A string that can be used in display of the draft's status
 * @property array|null $teams An array of all of the teams in the League. Capitalized abbreviation is key, full name is value.
 * @property array|null $historical_teams The teams the League had before, in the same shape as $teams
 * @property array|null $positions An array of all the positions in the League. Capitalized abbreviation is key, full name is value.
 * @property array|null $sports Array of all League keys (the values allowed for $draft_sport)
 * @property array|null $styles Array of all possible values used for $draft_style
 * @property array|null $statuses Array of all possible values used for $draft_status
 * @property array|null $depthChartPositions The Depth Chart positions of a Draft that uses them
 * @property bool|string $setting_up Set from the status when the Draft loads. An empty string on a locked Draft.
 * @property bool|string $in_progress Same as $setting_up
 * @property bool|string $complete Same as $setting_up
 * @property string $draft_create_time When the Draft was created. An empty string on a locked Draft.
 */
// Fetched with PDO::FETCH_CLASS/FETCH_INTO and decorated with display/security properties (draft_visible,
// is_locked, display_status, draft_create_time, ...) that are not columns, so dynamic properties stay.
#[\AllowDynamicProperties]
final class Draft {
  /** Stored `draft_status` values. See GLOSSARY.md: Setting Up, In Progress, Complete. */
  /** Carries the Draft Password of a request. Both clients send this name. */
  public const PASSWORD_HEADER = 'X-PhpDraft-DraftPassword';

  public const STATUS_SETTING_UP = 'undrafted';
  public const STATUS_IN_PROGRESS = 'in_progress';
  public const STATUS_COMPLETE = 'complete';

  public function __construct() {
    //Leaving this here in case any init is needed on new drafts.
  }

  /** @var int $draft_id The unique identifier for this draft */
  public $draft_id;

  /** @var int $manager_id The unique identifier for the commissioner that owns this draft */
  public $commish_id;

  /** @var string $draft_name The string identifier for this draft */
  public $draft_name;

  /** @var string $draft_sport */
  public $draft_sport;

  /** @var string $draft_status The description of the status is in */
  public $draft_status;

  /** @var string $draft_style Either 'serpentine' or 'standard' */
  public $draft_style;

  /** @var int|string $draft_rounds Number of rounds draft will have in total. An empty string on a locked Draft. */
  public $draft_rounds;
  
  /** @var int $draft_rounds Counter used to determine if a board is stale and needs updating. */
  public $draft_counter;

  /** @var string $draft_password Determines draft visibility */
  public $draft_password;

  /** @var string|null $draft_start_time datetime of when the draft was put into "started" status */
  public $draft_start_time;

  /** @var string|null $draft_end_time datetime of when the draft was put into "complete" status */
  public $draft_end_time;

  /** @var string $draft_stats_generated datetime of when the statistics for the draft were generated */
  public $draft_stats_generated;

  /** @var int|string $draft_current_round An empty string on a locked Draft */
  public $draft_current_round;

  /** @var int|string $draft_current_pick An empty string on a locked Draft */
  public $draft_current_pick;

  /** @var bool|null $nfl_extended Whether or not this draft uses extended NFL positions */
  public $nfl_extended;

  /**
   * @var bool|int|null $using_depth_charts Whether or not this draft uses depth chart positions. The column is 0 or 1,
   *   Load() gives a bool and a locked draft has null. Read it with UsesDepthCharts().
   */
  public $using_depth_charts;

  public function UsesDepthCharts(): bool {
    return $this->using_depth_charts == 1;
  }
}