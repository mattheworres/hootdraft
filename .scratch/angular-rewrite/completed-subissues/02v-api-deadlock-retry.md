# 02v: API: retry a transaction after a deadlock

**What to build:** A fix in the API for a defect that ticket 02a found. When two Drafts move to In Progress at the same time, the API can refuse one with `SQLSTATE[40001]: Serialization failure: 1213 Deadlock found`. See `AngularRewrite.md`, Section 2.1, item 11, and "Known compromises".

**Blocked by:** 02a

**Status:** completed

## Cause

`DraftService::UpdateDraftStatus` runs one transaction: it deletes the Picks and Trades of the Draft, then inserts the new Picks. For a new Draft the deletes match no rows, but InnoDB still takes a gap lock at the end of the `draft_id` index. Two such transactions each hold the gap lock and each wait to insert into it, so the database ends one of them. This is a reading of the code. Confirm it with `SHOW ENGINE INNODB STATUS` after a deadlock.

## Work

- [x] A functional test that shows the deadlock: two connections move two new Drafts to In Progress at the same time
- [x] `TransactionService::Run` runs the work again after a deadlock (SQLSTATE `40001`), up to three times, with a rollback before each new attempt. A transaction that is already open is not retried by the inner call
- [x] Check that the work of each `TransactionService::Run` caller is safe to run twice. Record a caller that is not safe, and do not retry it
- [ ] Optional: skip the deletes in `UpdateDraftStatus` when the Draft has no Picks and no Trades, so this transaction takes no gap lock
- [x] Remove the deadlock retry from `send()` in `e2e/helpers/api.ts`, so the E2E suite proves the fix
- [x] Remove the deadlock lines from "Known compromises" in `AngularRewrite.md` and from "Known limits" in `e2e/README.md`
- [x] `composer check` passes, and the E2E suite passes with `--repeat-each=4` in Chromium

## Notes

- `Run` retries after a deadlock. A caller that is not safe to run twice uses `RunWithoutRetry`.
- Not safe, so not retried:
  - the four `LoginUserService` transactions that send an email, and the `UsersInvitationService` invitation (each sends an email inside the transaction)
  - `PickService` and `TradeService` (`IncrementDraftCounter` raises `$draft->draft_counter` in memory, so a second run would raise the counter twice)
  - `ProPlayerService` (saving sets `pro_player_id` on each player passed in, and a second run refuses a player that has an ID)
- `LoginUserService::DeleteUser` is retried. A deadlock inside a Draft delete is not: `DraftService::DeleteDraft` turns it into a failed response, and `DeleteUser` throws a plain `\Exception`.
- `PickRepository::SetupPicks` wrapped each error in a new `\Exception`, which dropped the SQLSTATE. The wrapper is gone.
- The optional skip of the deletes is not done: the retry fixes the defect, and without the gap lock `DeadlockRetryTest` could no longer cause a deadlock.
- `DeadlockRetryTest` runs the second request in a child process (`tests/Support/move-draft-in-progress.php`). The test user has no `PROCESS` privilege, so the test waits two seconds for the child to reach its lock wait. The child prints how many transactions it began, and the test expects two: the deadlock and the retry.
