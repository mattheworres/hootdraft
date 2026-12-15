<?php
namespace HootDraft\Domain\Services;

use HootDraft\Domain\Repositories\DraftRepository;

/** The one place that begins, commits and rolls back database transactions for the services. */
class TransactionService {
  private const MAX_ATTEMPTS = 3;
  private const SERIALIZATION_FAILURE_SQLSTATE = '40001';

  public function __construct(private \PDO $pdo, private DraftRepository $drafts) {
  }

  /**
   * Runs $work in a transaction and returns what it returns. Any \Throwable, PHP \Errors included, rolls back and is
   * rethrown. Pending Draft cache resets are flushed after the commit or the rollback.
   *
   * After a deadlock (SQLSTATE 40001) the database has ended this transaction, and $work runs again in a new one, up
   * to MAX_ATTEMPTS attempts in all. $work must be safe to run twice: use RunWithoutRetry when it is not.
   *
   * When a transaction is already open, $work joins it (deleting a user deletes all their drafts as one unit): a
   * failure is rethrown as is, and the caller that opened the transaction owns the commit, the rollback, the retry
   * and the flush.
   */
  public function Run(callable $work): mixed {
    return $this->runInAttempts($work, self::MAX_ATTEMPTS);
  }

  /**
   * Run, without the retry after a deadlock: for work that sends an email or changes state outside the database,
   * including the objects the caller passes in.
   */
  public function RunWithoutRetry(callable $work): mixed {
    return $this->runInAttempts($work, 1);
  }

  private function runInAttempts(callable $work, int $maxAttempts): mixed {
    if ($this->pdo->inTransaction()) {
      return $work();
    }

    for ($attempt = 1; ; $attempt++) {
      try {
        return $this->runOnce($work);
      } catch (\PDOException $e) {
        if ($attempt >= $maxAttempts || !$this->isDeadlock($e)) {
          throw $e;
        }
      }
    }
  }

  private function runOnce(callable $work): mixed {
    $this->pdo->beginTransaction();

    try {
      $result = $work();
      $this->pdo->commit();

      return $result;
    } catch (\Throwable $e) {
      if ($this->pdo->inTransaction()) {
        $this->pdo->rollBack();
      }

      throw $e;
    } finally {
      $this->drafts->FlushPendingCacheResets();
    }
  }

  private function isDeadlock(\PDOException $e): bool {
    return ($e->errorInfo[0] ?? $e->getCode()) === self::SERIALIZATION_FAILURE_SQLSTATE;
  }
}
