# 06: Draft store and public Draft screens

**What to build:** The draft store and every screen that a viewer without a login can open. This is the highest-risk phase. See `AngularRewrite.md`, Section 3, phase 6, and Section 2.1, item 6.

**Blocked by:** 03, 05

**Status:** ready-for-agent

**Sub-tickets:** `06a-draft-store`, `06b-draft-loading-password-and-navigation`, `06c-draft-index`, `06d-draft-board`, `06e-picks-by-round-manager-and-search`, `06f-trades-and-draft-stats`, `06g-depth-chart`. 06c to 06g each need only 06b, so they can run in any order

**Note:** Build the draft store first, as its own pull request, then one pull request for each route group.

- [ ] Draft store (SignalStore) that replaces `app/features/shared/services/draft.service.js`: load a Draft, hold its status, and expose signals to the screens
- [ ] A "draft updates" source interface with one implementation, polling. Polling runs only while the Draft is In Progress and is not locked by a Draft Password. The store does not know that the source is polling
- [ ] Unit tests (test-first) for the store: start and stop of polling, a Draft change, a status change to Complete, the Draft Password lock
- [ ] Draft index for Setting Up, In Progress, and Complete
- [ ] Draft Board with the flip clock behind one wrapper component (the choice from ticket 03) and the "time is up" state
- [ ] Picks by Round, Picks by Manager, search, Draft Stats, Trades, Depth Chart (with drag and drop through the Angular CDK)
- [ ] The Draft Password prompt
- [ ] The multi-viewer inventory rows pass
- [ ] The inventory rows of each route group pass on the new client in four browsers and are marked as migrated
- [ ] Mark the rows that ticket 05a left unmigrated: LOGIN-03, LOGIN-04, LOGIN-13, NAV-08
- [ ] Mark the rows that tickets 05b and 05c left unmigrated: REG-09, VERIFY-04, LOST-05, RESET-06, INVITE-06
- [ ] Mark the row that ticket 05d left unmigrated: PROFILE-02
- [ ] BOARD-01 sends the viewer from a screen that is not an auth route. `RouteHistoryStore` only answers for auth screens and their guards: give it the route before the current one (W-06)
- [ ] BOARD-08 ("Time's up!" when the Pick Timer reaches zero) failed once on Edge in CI (run 49934713384, pull request 151) and passed 15 of 15 times in Chromium. It sets the timer on the database clock and moves the Playwright clock, so a slow runner can pull them apart. When the Draft Board moves, find out if the test is flaky: repeat it with `--repeat-each` in each browser, and in CI. If it is, remove the cause, so the test does not depend on the two clocks agreeing. Do not retry it or mark it flaky. It failed again on 2026-12-16 (ticket 05b, AngularJS, Chromium on the Ryzen box): the time was over before the board loaded. 05b widened the margin from 5 to 15 seconds. Still repeat it in each browser when the Draft Board moves
- [ ] Each pull request adds its screens to the screenshot report and reviews the differences. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message. See step 4 of "When you migrate a route group" in `e2e/README.md`
