# 06i: BOARD-08 does not depend on the speed of the board load

**What to build:** The test BOARD-08 (the flip clock changes to "Time's up!" when the Pick Timer reaches zero) reads the time that is left and moves the clock past it, so a slow load of the Draft Board does not make it fail. Part of ticket 06. Tests only, no application code changes.

**Blocked by:** 06h

**Status:** completed

**Facts:** BOARD-08 failed on Edge in CI (run 49934713384, pull request 151), and on Chromium on 2026-12-16 (ticket 05b). 05b widened the margin from 5 to 15 seconds. The time runs on the database clock from the setup on, so a load of more than 15 seconds used it up before the board showed.

- [x] The cause is proven on the old test: with the `timer/remaining` answer held for 20 seconds, "Time's up!" shows before the flip clock does (queue 1228-163632-daaa, AngularJS, Chromium: failed as predicted)
- [x] The new test passes with that answer held for 18 seconds (queue 1228-164213-4ff7, AngularJS, Chromium: passed). The hold is not in the final diff
- [x] BOARD-07, BOARD-08, and BOARD-09 pass with `--repeat-each 10` on AngularJS: 30 of 30 in Chromium, 30 of 30 in Firefox, and 30 of 30 in WebKit (queue 1228-164326-0386, -ba84, -5712)
- [x] The assertions do not change
- [x] The hand-off runs pass on the final code. `hoot-queue add e2e --whole`, AngularJS and helpers (queue 1228-165523-fcd5): 375 as expected, 0 failed. `hoot-queue add e2e --client angular`, new client (queue 1228-165523-81ea): 107 as expected, 0 failed
- [x] Before the commit, give the human reviewer a commit message

## Comments

**2026-12-28:** With the clock paused, the hide animation of the flip clock never ended, so the test resumes the clock after it moves it (queue 1228-164117-72ad). The limit is now the Playwright test timeout of 30 seconds, not the Pick Timer.
