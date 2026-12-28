# 06h: The Playwright clock keeps the timer order of a browser

**What to build:** One E2E helper that installs the Playwright clock with zero-delay timers in the right order, used by every test that installs the clock. Part of ticket 06. No application code changes.

**Blocked by:** none

**Status:** completed

**Facts (2026-12-28):** ADDPICK-11 failed on Edge in CI (pull request 160, run 51858517488): the overlay "Loading current pick..." never cleared, although the API had answered. The cause is in the clock of Playwright 1.65.1 (`ClockController.addTimer` in `playwright-core`).

- `$loading.start` and `$loading.finish` of `angular-loading` each set a timer with zero delay
- The clock makes a timer that is set inside another timer due at `now + 1`, and one that is set from a network answer due at `now`, which can be stale. On a busy page the second timer runs first. A browser runs them in the order they were set
- On Chromium, with the page blocked right after the request: the overlay stayed in 0 of 31 runs without the clock, in 13 of 31 with it, and in 0 of 31 with the clock and each zero delay raised to 1 ms

- [x] A helper in `e2e/helpers/` installs the clock and raises each `setTimeout` delay below 1 ms to 1 ms. A comment says why, and when it can go: when Playwright keeps the order
- [x] Every `clock.install()` in `e2e/` goes through the helper, for the second viewer too
- [x] A test in `helpers.spec.ts`, written first, fails each time without the correction and passes with it. It does not depend on the speed of the machine
- [ ] Every spec file that uses the clock passes with `--repeat-each 5` on AngularJS in Chromium, Firefox, and WebKit. Report each failure with its cause. Do not run it again to get a pass
- [x] The migrated rows pass on the new client. `hoot-queue add e2e --client angular` (queue 1228-093719-2f28): 107 as expected, 0 failed, 0 flaky, 0 skipped
- [x] `e2e/README.md` says to install the clock with the helper, and why
- [x] The whole suite passes. `hoot-queue add e2e --whole`, AngularJS and helpers (queue 1228-093719-9eaa): 375 as expected, 0 failed, 0 flaky, 0 skipped
- [x] Before the commit, give the human reviewer a commit message

## Comments

**Repeat runs (2026-12-28, AngularJS):** Chromium 1000 passed, Firefox 1000 passed, WebKit 999 passed and 1 failed, so that box stays open. ADDPICK-02 "the search box has the focus again" passed once in 5 although it is marked to fail (W-46). The test does not install the clock. It slows `.modal-dialog`, but `$animateCss` reads the timing of the modal window element only. The maintainer decides what happens to that test. These runs came before `pauseClock` replaced four identical `pauseAt` lines.
