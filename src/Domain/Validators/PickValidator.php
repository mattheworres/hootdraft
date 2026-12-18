<?php
namespace HootDraft\Domain\Validators;

use HootDraft\Domain\Entities\Draft;
use HootDraft\Domain\Entities\Pick;
use HootDraft\Domain\Repositories\DepthChartPositionRepository;
use HootDraft\Domain\Repositories\DraftDataRepository;

class PickValidator {
  public function __construct(
    private DraftDataRepository $draftData,
    private DepthChartPositionRepository $depthChartPositions,
  ) {
  }

  public function IsPickValidForAdd(Draft $draft, Pick $pick) {
    $errors = new ValidationErrors();

    $this->validateEntry($draft, $pick, $errors);
    $this->validateNameLengths($pick, $errors);

    if ($draft->draft_current_pick != $pick->player_pick) {
      $errors->add("Pick #$pick->player_pick is not the current pick for draft #$draft->draft_id.");
    }

    $this->validateTeamAndPosition($draft, $pick, $errors);

    return $errors->toResponse();
  }

  public function IsPickValidForUpdate(Draft $draft, Pick $pick) {
    $errors = new ValidationErrors();

    $this->validateEntry($draft, $pick, $errors);

    if (is_null($pick->pick_time)) {
      $errors->add("Pick #$pick->player_pick has not been made yet.");
    }

    $this->validateNameLengths($pick, $errors);
    $this->validateTeamAndPosition($draft, $pick, $errors);

    return $errors->toResponse();
  }

  public function IsPickValidForDepthChartUpdate(Draft $draft, Pick $pick) {
    $errors = new ValidationErrors();

    $this->validatePickBelongsToDraft($draft, $pick, $errors);

    if (!$draft->UsesDepthCharts()) {
      $errors->add("Draft #$draft->draft_id does not use depth charts.");
    } else if ($pick->depth_chart_position_id !== null) {
      $this->validateDepthChartPositionBelongsToDraft($draft, $pick, $errors);
    }

    return $errors->toResponse();
  }

  /** The commissioner's entry is complete, and for this draft */
  private function validateEntry(Draft $draft, Pick $pick, ValidationErrors $errors): void {
    $entry = [$pick->first_name, $pick->last_name, $pick->team, $pick->position];

    if (count(array_filter($entry)) < count($entry)) {
      $errors->add("One or more missing fields.");
    }

    $this->validatePickBelongsToDraft($draft, $pick, $errors);
  }

  private function validatePickBelongsToDraft(Draft $draft, Pick $pick, ValidationErrors $errors): void {
    if ($pick->draft_id != $draft->draft_id) {
      $errors->add("Pick does not belong to draft #$draft->draft_id.");
    }
  }

  private function validateNameLengths(Pick $pick, ValidationErrors $errors): void {
    if (strlen((string) $pick->first_name) > 255) {
      $errors->add("First name is above maximum length.");
    }

    if (strlen((string) $pick->last_name) > 255) {
      $errors->add("Last name is above maximum length.");
    }
  }

  private function validateTeamAndPosition(Draft $draft, Pick $pick, ValidationErrors $errors): void {
    if (!array_key_exists((string) $pick->team, $this->draftData->GetTeams($draft->draft_sport))) {
      $errors->add("Team $pick->team is an invalid value.");
    }

    if (!array_key_exists((string) $pick->position, $this->draftData->GetPositions($draft->draft_sport))) {
      $errors->add("Position $pick->position is an invalid value.");
    }
  }

  /** A null position is the "Unassigned" bucket; anything else has to be one of this draft's positions */
  private function validateDepthChartPositionBelongsToDraft(Draft $draft, Pick $pick, ValidationErrors $errors): void {
    $positionIds = array_map(fn($position) => (int) $position->id, $this->depthChartPositions->LoadAll($draft->draft_id));

    if (!in_array((int) $pick->depth_chart_position_id, $positionIds, true)) {
      $errors->add("Depth chart position #$pick->depth_chart_position_id does not belong to draft #$draft->draft_id.");
    }
  }
}
