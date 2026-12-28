# Writing style

Follow `docs/writing-style.md`, but stick to these rules for agentic conversation as well (in particular, maintain signal integrity but keep sentence complexity and verbosity to a minimum).

## Commands

Run inside the php container.

- Tests: `docker compose exec -T php composer test` (one file: add `-- tests/Functional/AuthenticationTest.php`)
- PHPStan, glossary terms and tests together: `docker compose exec -T php composer check`
- E2E tests: `npx playwright test --project=chromium --project=helpers` in `e2e/`. CI runs the other three browsers.
- Hand-off: after your last change, including fixes from code review and CodeScene, run what `node bin/check-e2e-fresh` asks for. The changed files decide the runs: the migrated rows on the new client, and on AngularJS nothing, the changed spec files, or the whole suite (above). A Stop hook runs the check, `bin/check-terms`, and `bin/review-status`.
- Edit files with the Edit tool by default, but you may use scripted replaces IF it replaces 3 or more Edit tool calls (but ensure the change isn't mangled). You do _not_ need to report this to the human reviewer.
- When working through a markdown ticket, tick the boxes for work completed as it is completed. Prior to handing work over, change the status to `awaiting-human-review`. The human reviewer will change it to completed. Never set completed yourself (agent). If a ticket already says completed, the reviewer set it: leave the status and the file location as they are. Subissues moved to `completed-subissues/` can be assumed to also be the work of a human reviewer, not to be undone by the agent.
- Commits will be blocked.
- Never run `git add -N`. Git GUI cannot stage an intent-to-add file. To show new files in a diff for review, stage them with `git add`, or list them with `git ls-files --others --exclude-standard`.

## Comments

Comment only non-obvious decisions: workarounds, external constraints, and reasons the code can't express. Code should be self-documenting otherwise.

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix), plus `awaiting-human-review` for finished work the maintainer has not reviewed yet. Recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Code Health

In the `mattpocock-skills:implement` skill, run the CodeScene `code_health_review` tool before the `code-review` skill. Plan the refactors from its Code Health findings together with the review findings.

### Code review

In the `mattpocock-skills:code-review` skill, number every actionable finding with one scheme, 1–N, across both axes. Keep the Standards and Spec sections separate. Use bullets only for notes that need no action. The implementer ticks the ticket and sets its status after the review, so review the ticket's scope, not its boxes or status.

Give the findings to the maintainer as a review file: see `docs/agents/review-decisions.md`.

## CodeScene MCP

After changing code, run `code_health_review` on the changed files. If Code Health drops, fix the issues, run the review again, and use `code_health_score` to confirm the result. Before finishing, run `pre_commit_code_health_safeguard` and only stop when it passes.
