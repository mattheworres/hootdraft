# 07: Commissioner screens

**What to build:** Every screen under `/commish`. See `AngularRewrite.md`, Section 3, phase 7.

**Blocked by:** 06

**Status:** ready-for-agent

**Sub-tickets:** `07a-create-and-edit-a-draft`, `07b-managers-and-draft-status-changes`, `07c-round-times`, `07d-add-and-edit-a-pick`, `07e-add-a-trade`. Each sub-ticket is blocked only by the 06 sub-tickets whose screens its tests open, so phase 7 can start before ticket 06 is complete

**Note:** One pull request for each route group. Split this ticket by route group when the phase starts.

- [ ] Create a Draft and edit a Draft, with the Depth Chart positions. Next to the Draft Password field, say that it is stored in plain text, so that nobody puts anything sensitive there (decided in 02x, see `AngularRewrite.md` Section 5)
- [ ] Managers: add, add many, reorder (drag and drop), edit, delete
- [ ] Round Times
- [ ] Add a Pick and edit a Pick, with the Pro Player search and the manual entry mode
- [ ] Add a Trade
- [ ] Draft status changes from the Draft index (start, and the other Commissioner actions)
- [ ] Unit tests for store logic
- [ ] The inventory rows of each route group pass on the new client in four browsers and are marked as migrated
- [ ] Each pull request adds its screens to the screenshot report and reviews the differences. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message. See step 4 of "When you migrate a route group" in `e2e/README.md`
