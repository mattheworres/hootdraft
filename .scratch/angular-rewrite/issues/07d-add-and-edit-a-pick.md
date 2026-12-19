# 07d: Add and edit a Pick

**What to build:** Route group 7D of `docs/flow-inventory.md`: `/commish/draft/:draft_id/picks/add` and `/commish/draft/:draft_id/picks/edit`. Part of ticket 07.

**Blocked by:** 06c, 06d. ADDPICK and EDITPICK rows check the saved Pick on the Draft Board

**Status:** ready-for-agent

- [ ] Add a Pick and edit a Pick, with the Pro Player search, the manual entry mode, and the duplicate Pick dialog
- [ ] The Pick form works on a copy of the Pick, so the duplicate check runs for a Manual Entry, and **Manual Entry** turns off after a save (W-44: ADDPICK-06, ADDPICK-07, ADDPICK-12, EDITPICK-04)
- [ ] With **Manual Entry** on, the Pick display follows the fields, and `null` counts as empty (W-45, ADDPICK-06)
- [ ] A failed duplicate check gives the toast "Unable to search for player already drafted" and enables the button (W-19, ADDPICK-12)
- [ ] The search box gets the focus once the working modal has closed and the next Pick has loaded (W-46: ADDPICK-02, ADDPICK-15)
- [ ] Add a Pick for a Setting Up or Complete Draft gives one warning toast and goes to the previous route (W-06, W-16: ADDPICK-09, ADDPICK-10). Edit a Pick for such a Draft gives the warning toast and goes to the Draft index (W-15, EDITPICK-05)
- [ ] After the save of an edited Pick, the client goes to the previous route (W-06, EDITPICK-03)
- [ ] Edit a Pick has **Cancel** (W-31, EDITPICK-06)
- [ ] A 401 on save gives one toast, from the shared session-expiry handler (W-33, EDITPICK-07)
- [ ] A Commissioner of another Draft goes to the Draft index (W-02: ADDPICK-14, EDITPICK-10), with the guard of ticket 07a
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. ADDPICK-13 and EDITPICK-09 (a guard, W-01) already passed in ticket 04 and are not marked yet
- [ ] If ticket 08b left PRO-02 unmigrated, mark it
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
