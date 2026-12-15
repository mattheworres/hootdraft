<?php

// Child process of DeadlockRetryTest: moves one Draft to In Progress on its own database connection.
// Usage: php move-draft-in-progress.php <draft_id>. Prints "ready" once booted, then the number of transactions it
// began, and exits 0 on success, or exits 1 with the errors on stderr.

use HootDraft\Domain\Entities\Draft;
use HootDraft\Domain\Repositories\DraftRepository;
use HootDraft\Domain\Services\DraftService;
use HootDraft\Kernel;

require dirname(__DIR__, 2) . '/tests/bootstrap.php';

$kernel = new Kernel('test', true);
$kernel->boot();
$container = $kernel->getContainer()->get('test.service_container');
$pdo = $container->get(\PDO::class);
$transactionsBegun = fn () => (int) $pdo->query("SHOW SESSION STATUS LIKE 'Com_begin'")->fetchColumn(1);

$draft = $container->get(DraftRepository::class)->Load((int) ($_SERVER['argv'][1] ?? 0), true);
$oldStatus = $draft->draft_status;
$draft->draft_status = Draft::STATUS_IN_PROGRESS;

$before = $transactionsBegun();
// Booting can take seconds on a slow machine, so the parent waits for this line instead of guessing
echo "ready\n";
fflush(STDOUT);
$response = $container->get(DraftService::class)->UpdateDraftStatus($draft, $oldStatus);

if (!$response->success) {
  fwrite(STDERR, implode('; ', $response->errors));
  exit(1);
}

echo $transactionsBegun() - $before;
