# 06j: The hand-off E2E runs follow what changed

**What to build:** `bin/check-e2e-fresh` decides from the changed files which local E2E runs a hand-off needs. Work on the new client no longer needs a full AngularJS run, because `client/` can't break the AngularJS client. Part of ticket 06.

**Blocked by:** 06h, and the BOARD-08 fix

**Status:** ready-for-agent

**Maintainer decision (2026-12-28):** locally, run the migrated rows on the new client each time, and the full AngularJS suite only when the change can affect it. CI stays as it is: each pull request runs everything on both clients in four browsers (`AngularRewrite.md`, section 2.4, item 3).

| Changed files | New client | AngularJS |
| --- | --- | --- |
| Only `client/`, `e2e/screenshots/`, or the "Migrated" column of `docs/flow-inventory.md` | All migrated rows | None |
| A spec file in `e2e/tests/`, except the specs of the `helpers` project | All migrated rows | That whole spec file |
| Anything else that the check watches: shared E2E code, the specs of the `helpers` project, the E2E stack, `app/`, `src/`, `config/` | All migrated rows | The full suite, with the `helpers` project |

- [ ] `bin/check-e2e-fresh` applies the table to the uncommitted files. With more than one kind of change, it asks for every run that applies. A path that it does not know needs the full suite
- [ ] It checks the new client's run for the first time: `e2e/test-results-angular/results.json` is unfiltered, newer than the last change, and has no unexpected and no flaky test. A changed `docs/flow-inventory.md` makes that run old, because the file selects the rows
- [ ] It checks that `client/dist` was built after the last change in `client/`, so that a run can't pass on an old build
- [ ] For changed spec files, it accepts one AngularJS run in Chromium that names every changed file, without `-g`
- [ ] When a run is missing, the message names each missing run and its exact command, and the reason (which file)
- [ ] The files that change the PHP side are watched too: `db/`, `resources/`, `docker/`, `composer.json`, and `composer.lock`. Today a change there needs no run
- [ ] Tests for the choice of runs, written first: one for each row of the table, a mix of rows, an unknown path, an old build, an old run, and a filtered run
- [ ] A filtered run on the new client no longer overwrites the result of its full run, as `test-results-filtered/` does for AngularJS
- [ ] The hand-off rule in `CLAUDE.md`, `CODING_STANDARDS.md`, `.kiro/steering/KIRO.md`, and `e2e/README.md` says the same as the check, in few words
- [ ] CI is unchanged
- [ ] Before the commit, give the human reviewer a commit message
