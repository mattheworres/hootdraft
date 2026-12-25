# 06b: Draft loading, Draft Password, and Draft navigation

**What to build:** Route group 6A of `docs/flow-inventory.md`: the part that each route with a Draft ID shares. That is the Draft navigation bar, the Commissioner Toolbox menu, the "Unable to load draft" panel, and the Draft Password prompt. The Draft routes that a later sub-ticket builds keep their placeholder inside this part. Part of ticket 06.

**Blocked by:** 06a

**Status:** awaiting-human-review

- [x] The Draft navigation bar for each Draft status, with the **Picks** menu and the **Stats** and **Depth Charts** links where they apply
- [x] The **Commissioner Toolbox** menu for the Commissioner and for an Admin. Its actions are ticket 07b: here they only need to show
- [x] The "Connection Issues" panel after five failed polls (DRAFT-12)
- [x] A missing Draft shows the "Unable to load draft" panel and one toast (W-07)
- [x] The "Draft Locked" panel shows the Commissioner name (W-08). The Draft Password prompt shows, and a wrong Draft Password shows it again (PW-03). A correct Draft Password opens each route of the Draft with no dialog, for the life of the tab (PW-02)
- [x] On a locked Draft, each Draft route shows only the panel and the dialog (W-09)
- [x] The close button (×) of the Draft Password dialog closes it, the same as **Cancel** (W-10)
- [x] `RouteHistoryStore` only answers for auth screens and their guards. Give it the route before the current one, so that a Draft screen can send the viewer to the previous route (W-06). Ticket 06d (BOARD-01) and the later Draft screens use it
- [x] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [x] Unit tests for store logic, written test-first
- [x] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated, except PW-11, which needs the Draft Board (ticket 06d), and DRAFT-09, DRAFT-12, PW-02, PW-07 and PW-08, which need the Draft index (ticket 06c)
- [x] Mark the rows of phase 5 that need a Draft screen: LOGIN-03, LOGIN-04, LOGIN-13, REG-09, VERIFY-04, LOST-05, RESET-06, INVITE-06, PROFILE-02. `openDraftScreen` in `e2e/helpers/draft-screen.ts` waits for the Draft navigation bar only. LOGIN-04 needs the **Enter Pick** link of the Draft index, so ticket 06c marks it
- [x] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [x] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
