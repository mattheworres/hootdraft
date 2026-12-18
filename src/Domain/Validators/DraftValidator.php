<?php
namespace HootDraft\Domain\Validators;

use HootDraft\Domain\Entities\Draft;
use HootDraft\Domain\Models\DepthChartPositionCreateModel;
use HootDraft\Domain\Models\HootDraftResponse;
use HootDraft\Domain\Repositories\DraftDataRepository;
use HootDraft\Domain\Repositories\DraftRepository;
use HootDraft\Domain\Repositories\ManagerRepository;
use HootDraft\Domain\Services\DraftService;
use HootDraft\Security\User;
use Symfony\Component\HttpFoundation\Request;

class DraftValidator {
  /** How long after a Draft completes that Picks and Trades can still be worked on. */
  private const COMPLETE_GRACE_SECONDS = 600;

  public function __construct(
    private DraftRepository $draftRepository,
    private DraftDataRepository $draftData,
    private DraftService $draftService,
    private ManagerRepository $managers,
    private DepthChartPositionValidator $depthChartValidator,
  ) {
  }

  public function DraftViewAccess($draft_id, Request $request, ?User $current_user): DraftViewAccess {
    $draft = $this->draftRepository->Load($draft_id);
    $draft_password = (string) $request->headers->get(Draft::PASSWORD_HEADER, '');

    if ($this->IsDraftEditableForUser($draft, $current_user) || empty($draft->draft_password)) {
      return DraftViewAccess::Open;
    }

    if ($draft_password === '') {
      return DraftViewAccess::NoPassword;
    }

    return hash_equals((string) $draft->draft_password, $draft_password) ? DraftViewAccess::RightPassword : DraftViewAccess::WrongPassword;
  }

  public function IsDraftEditableForUser(Draft $draft, ?User $current_user) {
    if (empty($current_user)) {
      return false;
    }

    return $draft->commish_id == $current_user->getId() || $current_user->isAdmin();
  }

  /** $positions is null when the Draft does not use Depth Charts */
  public function IsDraftValidForCreate(Draft $draft, ?DepthChartPositionCreateModel $positions): HootDraftResponse {
    $validity = $this->IsDraftValidForCreateAndUpdate($draft);

    return $validity->success ? $this->depthChartValidator->ArePositionsValidOrAbsent($positions) : $validity;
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
      return $this->depthChartValidator->ArePositionsValidOrAbsent($positions);
    }

    return $this->depthChartValidator->AreSettingsUnchanged($draft, $positions, $storedUsingDepthCharts);
  }

  public function IsDraftValidForCreateAndUpdate(Draft $draft) {
    $errors = new ValidationErrors();

    $this->ValidateRequiredFields($draft, $errors);
    $this->ValidatePasswordLength($draft, $errors);
    $this->ValidateNameLength($draft, $errors);
    $this->ValidateSport($draft, $errors);
    $this->ValidateStyle($draft, $errors);
    $this->ValidateNameUnique($draft, $errors);
    $this->ValidateRounds($draft, $errors);

    return $errors->toResponse();
  }

  public function IsDraftStatusValid(Draft $draft, $old_status) {
    $errors = new ValidationErrors();

    $this->ValidateStatusCanChange($draft, $old_status, $errors);
    $this->ValidateStatusIsKnown($draft, $errors);
    $this->ValidateManagersBeforeStart($draft, $errors);

    return $errors->toResponse();
  }

  public function IsDraftSettingUp(Draft $draft) {
    return $this->RequireStatus($draft, $this->draftService->DraftSettingUp($draft));
  }

  public function IsDraftSettingUpOrInProgress(Draft $draft) {
    return $this->RequireStatus($draft, $this->draftService->DraftSettingUp($draft) || $this->draftService->DraftInProgress($draft));
  }

  public function IsDraftInProgress(Draft $draft) {
    return $this->RequireStatus($draft, $this->draftService->DraftInProgress($draft));
  }

  public function IsDraftInProgressOrComplete(Draft $draft) {
    return $this->RequireStatus($draft, $this->draftService->DraftInProgress($draft) || $this->draftService->DraftComplete($draft));
  }

  public function IsDraftInProgressOrCompletedInLessThanTen(Draft $draft) {
    $is_complete = $this->draftService->DraftComplete($draft);

    if ($is_complete && !$this->EndedWithinGracePeriod($draft)) {
      return new HootDraftResponse(false, ["Unable to work on draft #$draft->draft_id: draft is complete and beyond the ten minute grace period."]);
    }

    return $this->RequireStatus($draft, $is_complete || $this->draftService->DraftInProgress($draft));
  }

  public function IsDraftComplete(Draft $draft) {
    return $this->RequireStatus($draft, $this->draftService->DraftComplete($draft));
  }

  private function RequireStatus(Draft $draft, bool $allowed): HootDraftResponse {
    $errors = new ValidationErrors();

    if (!$allowed) {
      $current_status_text = strtolower($this->draftData->GetStatuses()[$draft->draft_status] ?? '');
      $errors->add("Unable to work on draft #$draft->draft_id: draft is $current_status_text");
    }

    return $errors->toResponse();
  }

  private function EndedWithinGracePeriod(Draft $draft): bool {
    $end_time = new \DateTime($draft->draft_end_time, new \DateTimeZone("UTC"));

    return time() - $end_time->getTimestamp() < self::COMPLETE_GRACE_SECONDS;
  }

  private function ValidateRequiredFields(Draft $draft, ValidationErrors $errors): void {
    $required = [$draft->commish_id, $draft->draft_name, $draft->draft_sport, $draft->draft_style];

    if (count(array_filter($required)) < count($required)) {
      $errors->add("One or more missing fields.");
    }
  }

  private function ValidatePasswordLength(Draft $draft, ValidationErrors $errors): void {
    if (strlen((string) $draft->draft_password) > 255) {
      $errors->add("Password is above maximum length.");
    }
  }

  private function ValidateNameLength(Draft $draft, ValidationErrors $errors): void {
    if (strlen((string) $draft->draft_name) > 255) {
      $errors->add("Draft name is above maximum length");
    }
  }

  private function ValidateSport(Draft $draft, ValidationErrors $errors): void {
    $sport = (string) $draft->draft_sport;
    $length_fits = strlen($sport) >= 3 && strlen($sport) <= 4;
    $is_league = strlen($this->draftData->GetLeagues()[$sport] ?? '') > 0;

    if (!$length_fits || !$is_league) {
      $errors->add("Draft sport is an invalid value.");
    }
  }

  private function ValidateStyle(Draft $draft, ValidationErrors $errors): void {
    if (!array_key_exists((string) $draft->draft_style, $this->draftData->GetStyles())) {
      $errors->add("Draft style is an invalid value.");
    }
  }

  private function ValidateNameUnique(Draft $draft, ValidationErrors $errors): void {
    if (!$this->draftRepository->NameIsUnique($draft->draft_name, $draft->draft_id)) {
      $errors->add("Draft name is already taken, please choose a different name.");
    }
  }

  private function ValidateRounds(Draft $draft, ValidationErrors $errors): void {
    if ($draft->draft_rounds < 1 || $draft->draft_rounds > 30) {
      $errors->add("Invalid number of draft rounds.");
    }
  }

  private function ValidateStatusCanChange(Draft $draft, $old_status, ValidationErrors $errors): void {
    if ($old_status == Draft::STATUS_COMPLETE) {
      $errors->add("The draft is completed, therefore its status cannot be changed.");
    }

    if ($draft->draft_status == Draft::STATUS_COMPLETE) {
      $errors->add("You cannot set the draft as completed manually.");
    }
  }

  private function ValidateStatusIsKnown(Draft $draft, ValidationErrors $errors): void {
    if (empty($draft->draft_status)) {
      $errors->add("One or more missing fields.");
    }

    if (!array_key_exists((string) $draft->draft_status, $this->draftData->GetStatuses())) {
      $errors->add("Draft status is an invalid value.");
    }
  }

  private function ValidateManagersBeforeStart(Draft $draft, ValidationErrors $errors): void {
    if ($draft->draft_status == Draft::STATUS_IN_PROGRESS && !$this->managers->DraftHasManagers($draft->draft_id)) {
      $errors->add("A draft must have at least 2 managers before it can begin.");
    }
  }
}
