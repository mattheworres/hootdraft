# 06d: Draft Board

**What to build:** Route group 6C of `docs/flow-inventory.md`: `/draft/:draft_id/board`. Part of ticket 06.

**Blocked by:** 06b

**Status:** ready-for-agent

- [ ] The Draft Board, which uses the whole screen, with the Pick cells and the "time is up" state
- [ ] The flip clock behind one wrapper component, with `@mattheworres/flipclock` (the choice of ticket 03). Record the choice in `AngularRewrite.md`: in Phase 3, and in Section 5 as a package beyond Section 2.1, item 9. Ticket 03 recorded it only in its own file
- [ ] A Setting Up Draft gives a warning toast and goes to the previous route (W-06, BOARD-01)
- [ ] A poll that finds changed Picks skips a missing last Pick and updates each changed Pick (W-40, BOARD-15)
- [ ] After a reset, a second viewer gets the Setting Up result (W-39, BOARD-18)
- [ ] BOARD-08 ("Time's up!" when the Pick Timer reaches zero) is timing-sensitive. It failed on Edge in CI (run 49934713384, pull request 151) and on Chromium on the Ryzen box in 05b, and passed 15 of 15 times in Chromium. It sets the timer on the database clock and moves the Playwright clock, so a slow runner can pull them apart. 05b widened the margin from 5 to 15 seconds. Repeat it with `--repeat-each` in each browser, and in CI. If it is flaky, remove the cause, so the test does not depend on the two clocks agreeing. Do not retry it or mark it flaky
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic and the timer calculation, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. BOARD-13 to BOARD-18 are multi-viewer rows
- [ ] Mark PW-11 of route group 6A (a second viewer enters the Draft Password on the Draft Board and sees a new Pick)
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`. The flip clock moves, so mask it if it does not show 0% on AngularJS
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
