# Retro: 05a and 05b — your decisions

Put one mark in each box, then tell the agent you are done:

- `[x]` approve the proposed fix
- `[?]` question (write it after `Q:` under the item)
- `[ ]` not interested

Sources: sessions `65c8468c` (05a review and fixes) and `62012abe` (05b implementation and review), the 04 and 05a review files, and the repo's hooks.

## Broken guardrails

- [x] **1. The Stop hook never runs.** `bin/check-e2e-fresh` is mode `100644` in git, so the hook fails with `permission denied` (exit 126). Claude Code treats that as a non-blocking error, so the hand-off gate has been off the whole time. Agents ran the check by hand because `CLAUDE.md` says to. Fix: call it as `node bin/check-e2e-fresh` in `.claude/settings.json`, and mark it executable in git.
  Done. Both, and `bin/check-e2e-fresh` now exits 0 or 2 as the hook expects.
- [x] **2. The pre-commit hook is not wired.** `core.hooksPath` is unset, and `.githooks/pre-commit` is not executable, so `check-terms` never runs on commit. That is why the glossary terms got through again in 05b (commit `e42e308`): the agent ran `ng test` and E2E but not `composer check`, and nothing stopped the commit. Fix: mark the hook executable, run `git config core.hooksPath .githooks`, and add `check-terms` to the Stop hook for dirty `client/` and `e2e/` files, so the agent sees it before hand-off.
  Changed: the Stop hook runs `check-terms` on every stop, not only for dirty files. It takes half a second and scans the whole repo. It uses the host `php`, or Docker without it. The pre-commit hook needs the developer box running, because it calls `docker compose exec`.

## Review noise

- [x] **3. Every review reports the ticket bookkeeping.** "Ticket not updated" appears in 3 of the 4 reviews of 05a and 05b. The review runs before hand-off, so this is always true and never actionable. Fix: one line in the `code-review` section of `CLAUDE.md`: the implementer ticks the ticket and sets its status after the review, so the review checks the code, the docs, and the ticket's scope only.
  Done. The line is in a new "Code review" section of `CLAUDE.md`.

## Wasted E2E runs

- [?] **4. A filtered run destroys the last whole-suite result.** Any `-g` or file run overwrites `e2e/test-results/results.json`. In 05a, a BOARD-08 `--repeat-each` run cost a 4-minute rerun on the box. Fix: the JSON reporter writes `results.json` only for an unfiltered run, and filtered runs write `results-filtered.json`. `check-e2e-fresh` stays as it is.
Q: I'm cool with this, but can you please just provide a definition for what "unfiltered" and "filtered" means in this context? thx
A: A whole-suite run is exactly `npx playwright test --project=chromium --project=helpers`, with no other argument: the same test `bin/check-e2e-fresh` uses. Any other local run is filtered: a file name, `-g`, another or a missing `--project`, `--repeat-each`, `--workers`. A run on the new client (`E2E_CLIENT=angular`) already has its own `test-results-angular/`. Since your note says you are fine with it, I built it.
  Changed: a filtered run writes all of its output to `test-results-filtered/`, not only its JSON, because Playwright empties its output folder at the start of each run. CI keeps `test-results/`, because its shards count as filtered and it uploads that folder.

## Review files (your request)

- [x] **5. Move the review-file format into the repo.** Today it lives only in my memory for this project, and the 05a session first gave chat checkboxes before you corrected it. Fix: `docs/agents/review-decisions.md` holds the format and its lifecycle. The `code-review` section of `CLAUDE.md` points to it. The memory is then removed.
  Done.
- [x] **6. Give each item an outcome line.** After the work, each `[x]` item gets `Done.`, `Changed: …` or `Dropped: …`, and each `[?]` gets `A:` (04 used `Decision:` for this). This makes the file the record of what happened.
  Done. Format and steps are in `docs/agents/review-decisions.md`.
- [x] **7. Add `bin/review-status <file>`.** It lists unmarked items, `[?]` with no answer, and `[x]` with no outcome, and exits non-zero while any remain. The agent runs it before hand-off, and the Stop hook runs it on a dirty `reports/*-review.md`.
  Changed: every unmarked box reads as "not interested", so the script cannot list unmarked items. It reports `[x]` with no outcome and `[?]` with no answer. It checks each changed `.md` in `reports/`, so this retro file too.
- [x] **8. Make deleting the file safe.** At hand-off, the PR write-up gets a "Review decisions" list, one line per item with its outcome. Then the file can go once it's implemented, as you prefer. In 05b, the early delete cost one round trip: you pasted item 2 back.
  Changed: the decisions go in a collapsed `<details>` block in the write-up, so they cost no attention (see item 9).
- [x] **9. Maintainer adding this one: PR write-up must be succinct.** I put the previous generated PR review in the PR description, and as I was copying it, it became quite apparent that the first paragraph turned into a wall of text - and way too much. This is the sort of signal-to-noise tuning we can do to help keep human attention span is spent wisely. I think we can rely on the spirit of the "no useless comments" rules combined with the previous attempt I've used where content intended for human review requires a much higher SNR (Signal to Noise ratio - higher meaning better quality), and telling agents less is more is helpful. Thoughts?
  Done. I agree, and a rule with numbers works better than "be brief". The 05b write-up had 11 bullets under **What changed**, with sub-bullets. New section "Pull request write-up" in `docs/writing-style.md`: one opening sentence, at most five one-line bullets, a **Check this** list only for what needs you, one line of test results, and the review decisions collapsed. `e2e/README.md` points to it.

## The Ryzen box (no action)

- Worth keeping, but not worth more work. Twelve whole-suite runs over the two sessions. The whole command takes about 225 s against about 276 s of tests on the Mac: roughly 50 s each, so 10 minutes in all.
- The real gain is that the Mac stays free. In 05b, the new client's four-browser run went here while the AngularJS suite ran on the box.
- It also showed BOARD-08 as timing-sensitive, which led to the note in ticket 06. That's a useful side effect, not a cost.

## What works (no action)

- Two review agents in parallel: about 30 to 100 seconds each, and they found real bugs (04: five API mapping defects the unit tests missed).
- The checkable review file: you approved nearly every item, and `[?]` turned questions into decisions (04 item 10, 05b item 2).
- Test-first steps, the CodeScene safeguard before review, and the screenshot report, which caught a toast-timing difference in 05b.
- Flaky tests become ticket notes, not retries (BOARD-08 in ticket 06).
- Agents coped with tickets and files that you moved during review, without undoing your moves.
