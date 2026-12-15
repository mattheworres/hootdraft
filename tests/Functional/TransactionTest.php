<?php

namespace HootDraft\Tests\Functional;

use HootDraft\Domain\Services\TransactionService;
use PHPUnit\Framework\Attributes\Group;

/** The transaction helper against the real database connection */
#[Group('database')]
class TransactionTest extends CommishDraftTestCase
{
  protected static function domain(): string
  {
    return 'transaction-test.example';
  }

  public function testAnErrorRollsBackAndLeavesTheConnectionOutsideATransaction(): void
  {
    $transactions = static::getContainer()->get(TransactionService::class);

    try {
      $transactions->Run(function () {
        $this->createUser('Rolled');

        // A PHP \Error, not an \Exception: the services catch only \Exception, so the helper must roll this back itself
        throw new \TypeError('A PHP error');
      });
      $this->fail('The error was not rethrown');
    } catch (\TypeError) {
    }

    $this->assertFalse(static::getContainer()->get(\PDO::class)->inTransaction());
    $this->assertSame(0, (int) $this->db()->fetchOne("SELECT COUNT(*) FROM users WHERE email = 'rolled@transaction-test.example'"));
  }

  public function testACommittedRunKeepsItsWrites(): void
  {
    $transactions = static::getContainer()->get(TransactionService::class);

    $transactions->Run(fn () => $this->createUser('Kept'));

    $this->assertFalse(static::getContainer()->get(\PDO::class)->inTransaction());
    $this->assertSame(1, (int) $this->db()->fetchOne("SELECT COUNT(*) FROM users WHERE email = 'kept@transaction-test.example'"));
  }

  public function testADeadlockRunsTheWorkAgainInANewTransaction(): void
  {
    $transactions = static::getContainer()->get(TransactionService::class);
    $attempts = 0;

    $result = $transactions->Run(function () use (&$attempts) {
      if (++$attempts < 3) {
        throw $this->deadlock();
      }

      return $this->createUser('Third');
    });

    $this->assertSame(3, $attempts);
    $this->assertGreaterThan(0, $result);
    $this->assertSame(1, (int) $this->db()->fetchOne("SELECT COUNT(*) FROM users WHERE email = 'third@transaction-test.example'"));
  }

  public function testADeadlockOnTheThirdAttemptIsRethrown(): void
  {
    $this->assertSame(3, $this->attemptsUntilRethrown($this->deadlock()));
    $this->assertFalse(static::getContainer()->get(\PDO::class)->inTransaction());
  }

  public function testRunWithoutRetryDoesNotRunTheWorkAgain(): void
  {
    $this->assertSame(1, $this->attemptsUntilRethrown($this->deadlock(), 'RunWithoutRetry'));
  }

  public function testOtherDatabaseErrorsAreNotRunAgain(): void
  {
    $this->assertSame(1, $this->attemptsUntilRethrown(new \PDOException('Duplicate entry')));
  }

  /** Runs work that always throws $error through $method, and counts the runs before the error comes back out */
  private function attemptsUntilRethrown(\PDOException $error, string $method = 'Run'): int
  {
    $transactions = static::getContainer()->get(TransactionService::class);
    $attempts = 0;

    try {
      $transactions->$method(function () use (&$attempts, $error) {
        $attempts++;

        throw $error;
      });
      $this->fail('The error was not rethrown');
    } catch (\PDOException) {
    }

    return $attempts;
  }

  private function deadlock(): \PDOException
  {
    $e = new \PDOException('SQLSTATE[40001]: Serialization failure: 1213 Deadlock found');
    $e->errorInfo = ['40001', 1213, 'Deadlock found'];

    return $e;
  }
}
