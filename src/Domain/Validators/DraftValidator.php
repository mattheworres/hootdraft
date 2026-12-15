<?php
namespace HootDraft\Domain\Validators;

use HootDraft\Domain\Entities\Draft;
use HootDraft\Domain\Models\DepthChartPositionCreateModel;
use HootDraft\Domain\Models\HootDraftResponse;
use HootDraft\Domain\Repositories\DepthChartPositionRepository;
use HootDraft\Domain\Repositories\DraftDataRepository;
use HootDraft\Domain\Repositories\DraftRepository;
use HootDraft\Domain\Repositories\ManagerRepository;
use HootDraft\Domain\Services\DraftService;
use HootDraft\Security\CurrentUser;
use HootDraft\Security\User;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;

class DraftValidator {
  public function __construct(
    private DraftRepository $draftRepository,
    private DraftDataRepository $draftData,
    private DraftService $draftService,
    private ManagerRepository $managers,
    private DepthChartPositionRepository $depthChartPositions,
    private DepthChartPositionValidator $depthChartValidator,
    private CurrentUser $currentUser,
    #[Autowire('%hootdraft.draft_password_header%')] private string $draftPasswordHeader,
  ) {
  }

  public function DraftViewAccess($draft_id, Request $request): DraftViewAccess {
    $draft = $this->draftRepository->Load($draft_id);
    $current_user = $this->currentUser->get();
    $draft_password = (string) $request->headers->get($this->draftPasswordHeader, '');

    if ($current_user != null && ($draft->commish_id == $current_user->getId() || $current_user->isAdmin())) {
      return DraftViewAccess::Open;
    }

    if (empty($draft->draft_password)) {
      return DraftViewAccess::Open;
    }

    if ($draft_password === '') {
      return DraftViewAccess::NoPassword;
    }

    return hash_equals((string) $draft->draft_password, $draft_password) ? DraftViewAccess::RightPassword : DraftViewAccess::WrongPassword;
  }

  public function IsDraftEditableForUser(Draft $draft, ?User $current_user) {
    if (!empty($current_user) && $draft->commish_id == $current_user->getId()) {
      return true;
    }

    if (!empty($current_user) && $current_user->isAdmin()) {
      return true;
    }

    return false;
  }

  /** $positions is null when the Draft does not use Depth Charts */
  public function IsDraftValidForCreate(Draft $draft, ?DepthChartPositionCreateModel $positions): HootDraftResponse {
    $validity = $this->IsDraftValidForCreateAndUpdate($draft);

    return $validity->success ? $this->ArePositionsValid($positions) : $validity;
  }

  /**
   * $positions is null when the Draft does not use Depth Charts.
   *
   * After the Draft starts, Picks refer to Depth Chart positions. Thus, when the Draft is not Setting Up, the update
   * must send the stored Depth Chart settings without changes.
   */
  public function IsDraftValidForUpdate(Draft $draft, ?DepthChartPositionCreateModel $positions, bool $storedUsingDepthCharts): HootDraftResponse {
    $validity = $this->IsDraftValidForCreateAndUpdate($draft);

    if (!$validity->success) {
      return $validity;
    }

    if ($this->draftService->DraftSettingUp($draft)) {
      return $this->ArePositionsValid($positions);
    }

    $unchanged = $storedUsingDepthCharts === $draft->UsesDepthCharts()
      && ($positions === null || $positions->Matches($this->depthChartPositions->LoadAll((int) $draft->draft_id)));

    return $unchanged
      ? new HootDraftResponse(true)
      : new HootDraftResponse(false, ['Depth chart settings can only change while the draft is setting up.']);
  }

  private function ArePositionsValid(?DepthChartPositionCreateModel $positions): HootDraftResponse {
    return $positions === null
      ? new HootDraftResponse(true)
      : $this->depthChartValidator->AreDepthChartPositionsValid($positions);
  }

  public function IsDraftValidForCreateAndUpdate(Draft $draft) {
    $valid = true;
    $errors = array();
    $leagues = $this->draftData->GetLeagues();
    $draft_styles = $this->draftData->GetStyles();

    if (empty($draft->commish_id)
      || empty($draft->draft_name)
      || empty($draft->draft_sport)
      || empty($draft->draft_style)) {
      $errors[] = "One or more missing fields.";
      $valid = false;
    }

    if (!empty($draft->draft_password) && strlen($draft->draft_password) > 255) {
      $errors[] = "Password is above maximum length.";
      $valid = false;
    }

    if (strlen((string)$draft->draft_name) > 255) {
      $errors[] = "Draft name is above maximum length";
      $valid = false;
    }

    if (strlen((string)$draft->draft_sport) < 3 || strlen((string)$draft->draft_sport) > 4 || strlen($leagues[$draft->draft_sport] ?? '') == 0) {
      $errors[] = "Draft sport is an invalid value.";
      $valid = false;
    }

    if (!array_key_exists((string)$draft->draft_style, $draft_styles)) {

      $errors[] = "Draft style is an invalid value.";
      $valid = false;
    }

    if (!$this->draftRepository->NameIsUnique($draft->draft_name, $draft->draft_id)) {
      $errors[] = "Draft name is already taken, please choose a different name.";
      $valid = false;
    }

    if ($draft->draft_rounds < 1 || $draft->draft_rounds > 30) {
      $errors[] = "Invalid number of draft rounds.";
      $valid = false;
    }

    return new HootDraftResponse($valid, $errors);
  }

  public function IsDraftStatusValid(Draft $draft, $old_status) {
    $valid = true;
    $errors = array();
    $draft_statuses = $this->draftData->GetStatuses();

    if ($old_status == Draft::STATUS_COMPLETE) {
      $valid = false;
      $errors[] = "The draft is completed, therefore its status cannot be changed.";
    }

    if ($draft->draft_status == Draft::STATUS_COMPLETE) {
      $valid = false;
      $errors[] = "You cannot set the draft as completed manually.";
    }

    if (empty($draft->draft_status)) {
      $errors[] = "One or more missing fields.";
      $valid = false;
    }

    if (!array_key_exists((string) $draft->draft_status, $draft_statuses)) {
      $errors[] = "Draft status is an invalid value.";
      $valid = false;
    }

    if ($draft->draft_status == Draft::STATUS_IN_PROGRESS &&!$this->managers->DraftHasManagers($draft->draft_id)) {
      $valid = false;
      $errors[] = "A draft must have at least 2 managers before it can begin.";
    }

    return new HootDraftResponse($valid, $errors);
  }

  public function IsDraftSettingUp(Draft $draft) {
    $valid = true;
    $errors = array();
    $draft_statuses = $this->draftData->GetStatuses();
    $current_status_text = strtolower($draft_statuses[$draft->draft_status] ?? '');
    $is_setting_up = $this->draftService->DraftSettingUp($draft);

    if (!$is_setting_up) {
      $valid = false;
      $errors[] = "Unable to work on draft #$draft->draft_id: draft is $current_status_text";
    }

    return new HootDraftResponse($valid, $errors);
  }

  public function IsDraftSettingUpOrInProgress(Draft $draft) {
    $valid = true;
    $errors = array();
    $draft_statuses = $this->draftData->GetStatuses();
    $current_status_text = strtolower($draft_statuses[$draft->draft_status] ?? '');
    $is_setting_up = $this->draftService->DraftSettingUp($draft);
    $is_in_progress = $this->draftService->DraftInProgress($draft);

    if (!$is_setting_up && !$is_in_progress) {
      $valid = false;
      $errors[] = "Unable to work on draft #$draft->draft_id: draft is $current_status_text";
    }

    return new HootDraftResponse($valid, $errors);
  }

  public function IsDraftInProgress(Draft $draft) {
    $valid = true;
    $errors = array();
    $draft_statuses = $this->draftData->GetStatuses();
    $current_status_text = strtolower($draft_statuses[$draft->draft_status] ?? '');
    $is_in_progress = $this->draftService->DraftInProgress($draft);

    if (!$is_in_progress) {
      $valid = false;
      $errors[] = "Unable to work on draft #$draft->draft_id: draft is $current_status_text";
    }

    return new HootDraftResponse($valid, $errors);
  }

  public function IsDraftInProgressOrComplete(Draft $draft) {
    $valid = true;
    $errors = array();
    $draft_statuses = $this->draftData->GetStatuses();
    $current_status_text = strtolower($draft_statuses[$draft->draft_status] ?? '');
    $is_in_progress = $this->draftService->DraftInProgress($draft);
    $is_complete = $this->draftService->DraftComplete($draft);

    if (!$is_complete && !$is_in_progress) {
      $valid = false;
      $errors[] = "Unable to work on draft #$draft->draft_id: draft is $current_status_text";
    }

    return new HootDraftResponse($valid, $errors);
  }

  public function IsDraftInProgressOrCompletedInLessThanTen(Draft $draft) {
    $valid = true;
    $errors = array();
    $draft_statuses = $this->draftData->GetStatuses();
    $current_status_text = strtolower($draft_statuses[$draft->draft_status] ?? '');
    $is_in_progress = $this->draftService->DraftInProgress($draft);
    $is_complete = $this->draftService->DraftComplete($draft);
    $isLessThanTenMinutes = false;

    if ($is_complete) {
      $utc_timezone = new \DateTimeZone("UTC");
      $now_utc = new \DateTime('now', $utc_timezone);
      $end_time = new \DateTime($draft->draft_end_time, $utc_timezone);
      $now_seconds = $now_utc->getTimestamp();
      $end_seconds = $end_time->getTimestamp();
      $seconds_elapsed = $now_seconds - $end_seconds;

      if ($seconds_elapsed < 600) {
        $isLessThanTenMinutes = true;
      }
    }

    if (!$is_complete && !$is_in_progress) {
      $valid = false;
      $errors[] = "Unable to work on draft #$draft->draft_id: draft is $current_status_text";
    }

    if ($is_complete && !$isLessThanTenMinutes) {
      $valid = false;
      $errors[] = "Unable to work on draft #$draft->draft_id: draft is complete and beyond the ten minute grace period.";
    }

    return new HootDraftResponse($valid, $errors);
  }

  public function IsDraftComplete(Draft $draft) {
    $valid = true;
    $errors = array();
    $draft_statuses = $this->draftData->GetStatuses();
    $current_status_text = strtolower($draft_statuses[$draft->draft_status] ?? '');
    $is_complete = $this->draftService->DraftComplete($draft);

    if (!$is_complete) {
      $valid = false;
      $errors[] = "Unable to work on draft #$draft->draft_id: draft is $current_status_text";
    }

    return new HootDraftResponse($valid, $errors);
  }
}
