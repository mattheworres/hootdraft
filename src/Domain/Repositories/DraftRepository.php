<?php
namespace HootDraft\Domain\Repositories;

use HootDraft\Domain\Entities\Draft;
use HootDraft\Domain\Services\DatabaseCacheService;
use HootDraft\Domain\Services\DraftPresenter;

class DraftRepository {
  public function __construct(
    private \PDO $pdo,
    private DatabaseCacheService $cache,
    private DraftDataRepository $draftData,
    private DepthChartPositionRepository $depthChartPositions,
    private DraftPresenter $presenter,
  ) {
  }

  public function GetPublicDrafts($password = '') {
    return $this->FetchDrafts('', [], fn(Draft $draft) => $this->presenter->ForViewer($draft, (string) $password));
  }

  public function GetPublicDraftsByCommish($commish_id, $password = '') {
    return $this->FetchDrafts('WHERE commish_id = ?', [(int)$commish_id], fn(Draft $draft) => $this->presenter->ForViewer($draft, (string) $password));
  }

  //Note: this method is to be used by admin section only
  public function GetAllDraftsByCommish($commish_id) {
    return $this->FetchDrafts('WHERE commish_id = ?', [(int)$commish_id], function (Draft $draft) {
      $this->presenter->FormatTimesForClient($draft);

      return $draft;
    });
  }

  //Note: this method is to be used by admin section only
  //Skipping the security call here as we have not passed a request in (thus no currentUser) and this is only called by admin
  public function GetAllCompletedDrafts() {
    return $this->FetchDrafts('WHERE d.draft_status = ?', [Draft::STATUS_COMPLETE], fn(Draft $draft) => $this->presenter->Normalize($draft));
  }

  public function GetPublicDraft($id, $getDraftData = false, $password = '') {
    $cachedDraft = $this->GetCachedDraft($id);

    if ($cachedDraft != null) {
      $draft = $cachedDraft;
    } else {
      $draft = $this->FetchPublicDraftById($id);

      $this->SetCachedDraft($draft);
    }

    $draft = $this->presenter->ForViewer($draft, (string) $password);

    if ($getDraftData && !$draft->is_locked) {
      $draft->sports = $this->draftData->GetLeagues();
      $draft->styles = $this->draftData->GetStyles();
      $draft->statuses = $this->draftData->GetStatuses();
      $draft->teams = $this->draftData->GetTeams($draft->draft_sport);
      $draft->historical_teams = $this->draftData->GetHistoricalTeams($draft->draft_sport);
      $draft->positions = $this->draftData->GetPositions($draft->draft_sport);

      if ($draft->UsesDepthCharts()) {
        $draft->depthChartPositions = $this->depthChartPositions->LoadAll($draft->draft_id);
      }
    }

    return $draft;
  }

  /*
  * This method is only to be used internally or when the user has been verified as owner of the draft (or is admin)
  * (in other words, don't call this then return the result as JSON!)
  */
  public function Load($id, $bustCache = false) {
    $cachedDraft = $this->GetCachedDraft($id);

    if ($bustCache || $cachedDraft == null) {
      $draft = $this->FetchPublicDraftById($id);

      if ($bustCache) {
        $this->UnsetCachedDraft($draft->draft_id);
      }

      $this->SetCachedDraft($draft);
    } else {
      $draft = $cachedDraft;
    }

    $draft->draft_rounds = (int)$draft->draft_rounds;

    return $draft;
  }

  public function Create(Draft $draft) {
    $insert_stmt = $this->pdo->prepare("INSERT INTO draft
      (draft_id, commish_id, draft_create_time, draft_name, draft_sport, draft_status, draft_style, draft_rounds, draft_password, using_depth_charts)
      VALUES
      (NULL, ?, UTC_TIMESTAMP(), ?, ?, ?, ?, ?, ?, ?)");

    $insert_stmt->bindParam(1, $draft->commish_id);
    $insert_stmt->bindParam(2, $draft->draft_name);
    $insert_stmt->bindParam(3, $draft->draft_sport);
    $insert_stmt->bindParam(4, $draft->draft_status);
    $insert_stmt->bindParam(5, $draft->draft_style);
    $insert_stmt->bindParam(6, $draft->draft_rounds);
    $insert_stmt->bindParam(7, $draft->draft_password);
    $insert_stmt->bindParam(8, $draft->using_depth_charts);

    if (!$insert_stmt->execute()) {
      throw new \Exception("Unable to create draft.");
    }

    $draft = $this->Load((int)$this->pdo->lastInsertId(), true);

    // Load cached the new row; if the transaction rolls back, the flush must drop it
    $this->MarkPendingCacheReset($draft->draft_id);

    return $draft;
  }

  //Excluded properties in update:
  //draft_start_time/draft_end_time - updated in separate operations at start/end of draft
  //draft_current_round/draft_current_pick - updated when new picks are made
  //draft_counter - call IncrementDraftCounter instead - this call's made a lot independently of other properties.
  //draft_status - separate API call to update the draft status
  public function Update(Draft $draft) {
    $update_stmt = $this->pdo->prepare("UPDATE draft
      SET commish_id = ?, draft_name = ?, draft_sport = ?,
      draft_style = ?, draft_password = ?, draft_rounds = ?,
      using_depth_charts = ?
      WHERE draft_id = ?");

    $update_stmt->bindParam(1, $draft->commish_id);
    $update_stmt->bindParam(2, $draft->draft_name);
    $update_stmt->bindParam(3, $draft->draft_sport);
    $update_stmt->bindParam(4, $draft->draft_style);
    $update_stmt->bindParam(5, $draft->draft_password);
    $update_stmt->bindParam(6, $draft->draft_rounds);
    $update_stmt->bindParam(7, $draft->using_depth_charts);
    $update_stmt->bindParam(8, $draft->draft_id);

    if (!$update_stmt->execute()) {
      throw new \Exception("Unable to update draft.");
    }

    $this->ResetDraftCache($draft->draft_id);

    return $draft;
  }

  public function UpdateStatus(Draft $draft) {
    return $this->UpdateDraftRow("UPDATE draft SET draft_status = ? WHERE draft_id = ?",
      [$draft->draft_status, $draft->draft_id], "Unable to update draft status.", $draft);
  }

  public function UpdateStatsTimestamp(Draft $draft) {
    return $this->UpdateDraftRow("UPDATE draft SET draft_stats_generated = UTC_TIMESTAMP() WHERE draft_id = ?",
      [$draft->draft_id], "Unable to update draft's stats timestamp.", $draft);
  }

  public function IncrementDraftCounter(Draft $draft) {
    $incrementedCounter = (int)$draft->draft_counter + 1;

    $this->UpdateDraftRow("UPDATE draft SET draft_counter = ? WHERE draft_id = ?",
      [$incrementedCounter, $draft->draft_id], "Unable to increment draft counter.", $draft);

    return $incrementedCounter;
  }

  //$next_pick can't be type-hinted - can be null
  public function MoveDraftForward(Draft $draft, $next_pick) {
    if ($next_pick === null) {
      return $this->CompleteDraft($draft);
    }

    $draft->draft_current_pick = (int)$next_pick->player_pick;
    $draft->draft_current_round = (int)$next_pick->player_round;

    return $this->UpdateDraftRow("UPDATE draft SET draft_current_pick = ?, draft_current_round = ? WHERE draft_id = ?",
      [$draft->draft_current_pick, $draft->draft_current_round, $draft->draft_id], "Unable to move draft forward.", $draft);
  }

  private function CompleteDraft(Draft $draft) {
    $draft->draft_status = Draft::STATUS_COMPLETE;

    return $this->UpdateDraftRow("UPDATE draft SET draft_status = ?, draft_end_time = UTC_TIMESTAMP() WHERE draft_id = ?",
      [$draft->draft_status, $draft->draft_id], "Unable to move draft forward.", $draft);
  }

  //Used when we move a draft from "undrafted" to "in_progress":
  //Resets the draft counter
  //Sets the current pick and round to 1
  //Sets the draft start time to UTC now, nulls out end time
  public function SetDraftInProgress(Draft $draft) {
    $this->UpdateDraftRow("UPDATE draft
      SET draft_counter = 0, draft_current_pick = 1, draft_current_round = 1,
      draft_start_time = UTC_TIMESTAMP(), draft_end_time = NULL
      WHERE draft_id = ?", [$draft->draft_id], "Unable to set draft to in progress.", $draft);

    return 0;
  }

  public function NameIsUnique($name, $id = null) {
    if (!empty($id)) {
      $name_stmt = $this->pdo->prepare("SELECT draft_name FROM draft WHERE draft_name = ? AND draft_id <> ?");
      $name_stmt->bindParam(1, $name);
      $name_stmt->bindParam(2, $id);
    } else {
      $name_stmt = $this->pdo->prepare("SELECT draft_name FROM draft WHERE draft_name = ?");
      $name_stmt->bindParam(1, $name);
    }

    if (!$name_stmt->execute()) {
      throw new \Exception(sprintf("Draft name '%s' is invalid", $name));
    }

    return $name_stmt->rowCount() == 0;
  }

  public function DeleteDraft($draft_id) {
    $delete_stmt = $this->pdo->prepare("DELETE FROM draft WHERE draft_id = ?");
    $delete_stmt->bindParam(1, $draft_id);

    if (!$delete_stmt->execute()) {
      throw new \Exception("Unable to delete draft $draft_id.");
    }

    $this->ResetDraftCache($draft_id);

    return;
  }

  // Drafts whose cache was written or reset inside a transaction. A concurrent reader can re-cache the old row until
  // the commit lands, and a rollback can leave a cached row that no longer exists, so these are cleared again once
  // the service has committed or rolled back.
  private array $pendingCacheResets = array();

  private function ResetDraftCache($draft_id) {
    $this->MarkPendingCacheReset($draft_id);

    $this->UnsetCachedDraft($draft_id);
  }

  private function MarkPendingCacheReset($draft_id) {
    if ($this->pdo->inTransaction()) {
      $this->pendingCacheResets[$draft_id] = true;
    }
  }

  /** Call after committing or rolling back a transaction that wrote to draft rows. */
  public function FlushPendingCacheResets() {
    $draft_ids = array_keys($this->pendingCacheResets);
    $this->pendingCacheResets = array();

    foreach ($draft_ids as $draft_id) {
      $this->UnsetCachedDraft($draft_id);
    }
  }

  /** Reads the current pick straight from the DB and locks the row until the transaction ends. */
  public function LockCurrentPick(Draft $draft) {
    $stmt = $this->pdo->prepare("SELECT draft_current_pick FROM draft WHERE draft_id = ? FOR UPDATE");
    $stmt->bindParam(1, $draft->draft_id);

    if (!$stmt->execute()) {
      throw new \Exception("Unable to lock draft.");
    }

    return (int)$stmt->fetchColumn();
  }

  private function SetCachedDraft(Draft $draft) {
    $this->cache->SetCachedItem("draft$draft->draft_id", $draft);
  }

  private function GetCachedDraft($draft_id) {
    return $this->cache->GetCachedItem("draft$draft_id");
  }

  private function UnsetCachedDraft($draft_id) {
    $this->cache->DeleteCachedItem("draft$draft_id");
  }

  private function FetchPublicDraftById($id) {
    $draft = new Draft();

    $draft_stmt = $this->pdo->prepare("SELECT d.*, u.Name AS commish_name FROM draft d
      LEFT OUTER JOIN users u
      ON d.commish_id = u.id
      WHERE d.draft_id = ? LIMIT 1");

    $draft_stmt->setFetchMode(\PDO::FETCH_INTO, $draft);

    $draft_stmt->bindParam(1, $id, \PDO::PARAM_INT);

    if (!$draft_stmt->execute()) {
      throw new \Exception("Unable to load draft");
    }

    if (!$draft_stmt->fetch()) {
      throw new DraftNotFoundException("Unable to load draft");
    }

    $draft->using_depth_charts = $draft->using_depth_charts == 1;

    return $draft;
  }

  /** Runs a write against one draft row, then drops its cached copy. */
  private function UpdateDraftRow(string $sql, array $values, string $errorMessage, Draft $draft) {
    if (!$this->pdo->prepare($sql)->execute($values)) {
      throw new \Exception($errorMessage);
    }

    $this->ResetDraftCache($draft->draft_id);

    return $draft;
  }

  private function FetchDrafts(string $where, array $params, callable $present): array {
    $draftStatement = $this->pdo->prepare("SELECT d.*, u.Name AS commish_name FROM draft d
      LEFT OUTER JOIN users u
      ON d.commish_id = u.id
      $where
      ORDER BY draft_create_time DESC");

    $draftStatement->setFetchMode(\PDO::FETCH_CLASS, Draft::class);

    if (!$draftStatement->execute($params)) {
      throw new \Exception("Unable to load drafts.");
    }

    $drafts = array();

    while ($draft = $draftStatement->fetch()) {
      $drafts[] = $present($draft);
    }

    return $drafts;
  }
}
