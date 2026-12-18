<?php

namespace HootDraft\Domain\Services;

use HootDraft\Domain\Entities\Draft;
use HootDraft\Security\CurrentUser;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Shapes a loaded Draft for the client: display statuses, UTC-marked times, and what a viewer may see of a password-protected one. */
class DraftPresenter {
  public function __construct(
    private ClientTimeFormatter $timeFormatter,
    private CurrentUser $currentUser,
    // DraftService needs the draft repository, which needs this presenter
    #[Autowire(service: DraftService::class, lazy: true)] private DraftService $draftService,
  ) {
  }

  /** For the current viewer: normalized, then stripped of private fields unless they own it, are admin or know the password. */
  public function ForViewer(Draft $draft, string $password = ''): Draft {
    return $this->SetSecurityProperties($this->Normalize($draft), $password);
  }

  public function Normalize(Draft $draft): Draft {
    $draft->setting_up = $this->draftService->DraftSettingUp($draft);
    $draft->in_progress = $this->draftService->DraftInProgress($draft);
    $draft->complete = $this->draftService->DraftComplete($draft);

    $draft->display_status = $this->draftService->GetDraftStatusDisplay($draft);

    $this->FormatTimesForClient($draft);

    return $draft;
  }

  public function FormatTimesForClient(Draft $draft): void {
    $draft->draft_create_time = $this->timeFormatter->MarkAsUtc($draft->draft_create_time);
    $draft->draft_start_time = $this->timeFormatter->MarkAsUtc($draft->draft_start_time);
    $draft->draft_end_time = $this->timeFormatter->MarkAsUtc($draft->draft_end_time);
  }

  private function SetSecurityProperties(Draft $draft, string $password): Draft {
    $draft->draft_visible = empty($draft->draft_password);
    $draft->commish_editable = $this->ViewerCanEdit($draft);
    $draft->is_locked = false;

    if ($this->IsLockedFor($draft, $password)) {
      $draft->is_locked = true;
      $draft->draft_status = 'locked';
      $draft->display_status = 'Locked';
      $draft = $this->ProtectPrivateDraft($draft);
    }

    unset($draft->draft_password);

    return $draft;
  }

  private function ViewerCanEdit(Draft $draft): bool {
    $viewer = $this->currentUser->get();

    if (empty($viewer)) {
      return false;
    }

    return $draft->commish_id == $viewer->getId() || $viewer->isAdmin();
  }

  private function IsLockedFor(Draft $draft, string $password): bool {
    if ($draft->commish_editable || $draft->draft_visible) {
      return false;
    }

    return !hash_equals((string) $draft->draft_password, $password);
  }

  private function ProtectPrivateDraft(Draft $draft): Draft {
    $draft->draft_sport = '';
    $draft->setting_up = '';
    $draft->in_progress = '';
    $draft->complete = '';
    $draft->draft_style = '';
    $draft->draft_rounds = '';
    $draft->draft_counter = '';
    $draft->draft_start_time = null;
    $draft->draft_end_time = null;
    $draft->draft_current_pick = '';
    $draft->draft_current_round = '';
    $draft->draft_create_time = '';
    $draft->draft_stats_generated = '';
    $draft->nfl_extended = null;
    $draft->sports = null;
    $draft->styles = null;
    $draft->statuses = null;
    $draft->teams = null;
    $draft->historical_teams = null;
    $draft->positions = null;
    $draft->using_depth_charts = null;
    $draft->depthChartPositions = null;

    return $draft;
  }
}
