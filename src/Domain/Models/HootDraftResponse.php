<?php

namespace HootDraft\Domain\Models;

use Symfony\Component\HttpFoundation\Response;

/**
 * Services attach the result of an action to the response (the properties below) before it is serialized to JSON.
 *
 * @property mixed $allPicks
 * @property mixed $assets
 * @property mixed $commissioner
 * @property mixed $commissioners
 * @property mixed $current_pick
 * @property mixed $depthChartPositions
 * @property mixed $draft
 * @property mixed $draft_counter
 * @property mixed $draft_is_complete
 * @property mixed $draft_rounds
 * @property mixed $draft_statistics
 * @property mixed $historical_teams
 * @property mixed $invalidateLogin
 * @property mixed $is_admin
 * @property mixed $last_5_picks
 * @property mixed $manager
 * @property mixed $manager_id
 * @property mixed $managers
 * @property mixed $matches
 * @property mixed $name
 * @property mixed $next_5_picks
 * @property mixed $next_pick
 * @property mixed $pick
 * @property mixed $players
 * @property mixed $positions
 * @property mixed $possibleMatchExists
 * @property mixed $previous_pick
 * @property mixed $roles
 * @property mixed $round
 * @property mixed $roundTimes
 * @property mixed $round_picks
 * @property mixed $seconds_remaining
 * @property mixed $sendEmail
 * @property mixed $sports
 * @property mixed $statuses
 * @property mixed $teams
 * @property mixed $timer_enabled
 * @property mixed $trade
 * @property mixed $updated_picks
 * @property mixed $users
 */
#[\AllowDynamicProperties]
class HootDraftResponse {
  public function __construct($success = false, $errors = array()) {
    $this->success = $success;
    $this->errors = $errors;
  }

  public $success;
  public $errors;

  public function responseType($successResponse = Response::HTTP_OK) {
    return $this->success
      ? $successResponse
      : Response::HTTP_BAD_REQUEST;
  }
}
