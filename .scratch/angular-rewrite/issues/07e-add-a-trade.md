# 07e: Add a Trade

**What to build:** Route group 7E of `docs/flow-inventory.md`: `/commish/draft/:draft_id/trades/add`. Part of ticket 07.

**Blocked by:** 06c, 06d, 06f. ADDTRADE rows go to Trades after a save and check the Draft Board

**Status:** ready-for-agent

- [ ] Add a Trade: two Managers, their Picks, and the save
- [ ] The second Manager menu has no debug text (W-22, ADDTRADE-02)
- [ ] A Draft that is not In Progress gives a warning toast and goes to the previous route (W-06: ADDTRADE-06, ADDTRADE-07)
- [ ] A 401 on save gives one toast, from the shared session-expiry handler (W-33, ADDTRADE-08)
- [ ] A Commissioner of another Draft goes to the Draft index (W-02, ADDTRADE-10), with the guard of ticket 07a
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. ADDTRADE-09 (a guard, W-01) already passed in ticket 04 and is not marked yet
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
