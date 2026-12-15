<?php

namespace HootDraft\Tests\Functional;

use PHPUnit\Framework\Attributes\Group;

/** Two new Drafts moving to In Progress at the same time, as two requests on two database connections */
#[Group('database')]
class DeadlockRetryTest extends CommishDraftTestCase
{
  protected static function domain(): string
  {
    return 'deadlock-retry-test.example';
  }

  public function testAMoveToInProgressSurvivesADeadlockWithAnotherDraft(): void
  {
    $alice = $this->createUser('Alice');
    $first = $this->setupDraft($alice, 'First');
    $second = $this->setupDraft($alice, 'Second');

    // This connection plays the first request. It has done more work than the child will have, so the database
    // picks the child as the deadlock victim.
    $db = $this->db();
    $db->beginTransaction();
    $db->executeStatement("UPDATE draft SET draft_status = 'in_progress' WHERE draft_id = ?", [$first]);
    foreach ($db->fetchFirstColumn('SELECT manager_id FROM managers WHERE draft_id = ?', [$first]) as $managerId) {
      $db->executeStatement('UPDATE managers SET manager_name = CONCAT(manager_name, ?) WHERE manager_id = ?', ['!', $managerId]);
    }
    $db->executeStatement('DELETE FROM players WHERE draft_id = ?', [$first]);

    // The child moves the second Draft: its delete takes the same gap lock, and its insert of Picks waits for ours
    $child = proc_open(
      [PHP_BINARY, dirname(__DIR__) . '/Support/move-draft-in-progress.php', (string) $second],
      [1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
      $pipes,
    );
    $this->assertNotFalse($child);

    try {
      $this->waitForChildToBeBooted($pipes[1]);
      // The test user may not read the lock tables (no PROCESS privilege), so the child gets time to reach its wait
      sleep(2);

      // Our insert of the first Draft's Picks now waits for the child's gap lock: a deadlock, which ends the child
      $firstRequestError = null;
      try {
        $db->executeStatement('INSERT INTO players (draft_id, manager_id, player_round, player_pick) SELECT draft_id, manager_id, 1, draft_order FROM managers WHERE draft_id = ?', [$first]);
        $db->commit();
      } catch (\Throwable $e) {
        $db->rollBack();
        $firstRequestError = $e->getMessage();
      }

      $transactionsBegun = trim(stream_get_contents($pipes[1]));
      $errors = stream_get_contents($pipes[2]);
    } catch (\Throwable $e) {
      // A child left running would keep its locks and stall the tests after this one
      proc_terminate($child);
      proc_close($child);
      throw $e;
    }

    $this->assertSame(0, proc_close($child), "The second request failed: $errors");
    $this->assertNull($firstRequestError, 'The first request failed');
    $this->assertSame('2', $transactionsBegun, 'The second request did not deadlock and run again');
    foreach ([$first, $second] as $draft) {
      $this->assertGreaterThan(0, (int) $db->fetchOne('SELECT COUNT(*) FROM players WHERE draft_id = ?', [$draft]));
      $this->assertSame('in_progress', $db->fetchOne('SELECT draft_status FROM draft WHERE draft_id = ?', [$draft]));
    }
  }

  /** Booting the kernel can take seconds on a slow machine, so wait for the child to say so rather than guess */
  private function waitForChildToBeBooted($stdout): void
  {
    $read = [$stdout];
    $none = [];
    $this->assertSame(1, stream_select($read, $none, $none, 60), 'The second request did not start');
    $this->assertSame("ready", trim((string) fgets($stdout)), 'The second request did not start');
  }

  private function setupDraft(int $commishId, string $name): int
  {
    $draft = $this->createDraft($commishId, 'undrafted', null, ['draft_name' => $name]);
    $this->createManager($draft, "$name A", 1);
    $this->createManager($draft, "$name B", 2);

    return $draft;
  }
}
