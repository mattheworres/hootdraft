# 07a: Create and edit a Draft

**What to build:** Route group 7A of `docs/flow-inventory.md`: `/commish/draft/create` and `/commish/draft/:draft_id/edit`. Part of ticket 07.

**Blocked by:** 06c

**Status:** ready-for-agent

- [ ] Create a Draft and edit a Draft, with the Depth Chart positions
- [ ] Next to the **Draft Password** field, say that it is stored in plain text, so that nobody puts anything sensitive there (decided in 02x, see `AngularRewrite.md` Section 5)
- [ ] Each validation message shows after the field loses focus, the same as the auth forms (W-17: CREATE-10, EDIT-04)
- [ ] The note about IR, DL, and NA positions shows for "DL" unless the League is NFLE (W-23, CREATE-07)
- [ ] Edit Draft for a Draft that is not Setting Up warns and goes to the Draft index (W-15, EDIT-07)
- [ ] A Commissioner on a `/commish` route of the Draft of another user goes to the Draft index (W-02, EDIT-10). Use the Commissioner that the draft store gives (ticket 06a). Ticket 04 left this out. Tickets 07c, 07d, and 07e use the same guard
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. CREATE-12 and EDIT-09 (a guard, W-01) already passed in ticket 04 and are not marked yet
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
