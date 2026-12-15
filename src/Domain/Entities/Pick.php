<?php
namespace HootDraft\Domain\Entities;

//Previously known as "Player_Object" - renamed "Pick" to reduce my own confusion
/**
* @property string $manager_name Name of the manager that made the pick. NOTE: Only available on selected picks, and is kind've a cheat.
* @property bool $on_the_clock If the current pick is the one "on the clock" in an in-progress draft
* @property int $search_score
* @property bool $selected If this pick has been selected yet - driven from if $pick_time is null or not
* @property string|null $position_eligibility The depth chart position the pick is eligible for. A column of `players`, set by the depth chart update.
*/
#[\AllowDynamicProperties]
class Pick {
  /** @var int */
  public $player_id;

  /** @var int The ID of the manager this player belongs to */
  public $manager_id;

  /** @var int The ID of the draft this player belongs to */
  public $draft_id;

  /** @var string|null */
  public $first_name;

  /** @var string */
  public $last_name;

  /** @var string The professional team the player plays for. Stored as three character abbreviation */
  public $team;

  /** @var string The position the player plays. Stored as one to three character abbreviation. */
  public $position;

  /** @var int The counter value indicating in what order this pick was edited in relation to the entire draft */
  public $player_counter;

  /** @var string|null Timestamp of when the player was picked. Use strtotime to convert for comparisons, NULL for undrafted */
  public $pick_time;

  /** @var int|null Amount of seconds that were consumed during this pick since previous pick. NULL for undrafted */
  public $pick_duration;

  /** @var int Round the player was selected in */
  public $player_round;

  /** @var int Pick the player was selected at */
  public $player_pick;

  /** @var int|null Depth Chart Position Id FK to the depth chart position table */
  public $depth_chart_position_id;

  /** In-memory check: a pick is selected once it has both a pick time and a duration. */
  public function HasBeenSelected(): bool {
    return !is_null($this->pick_time) && !is_null($this->pick_duration);
  }
}
