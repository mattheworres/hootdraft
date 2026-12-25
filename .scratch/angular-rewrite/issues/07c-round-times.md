# 07c: Round Times

**What to build:** Route group 7C of `docs/flow-inventory.md`: `/commish/draft/:draft_id/timers`. Part of ticket 07.

**Blocked by:** 06c, 06d. TIMES-04 and TIMES-05 check the Pick Timer on the Draft Board

**Status:** ready-for-agent

- [ ] Round Times, with **Use Pick Timers** and **One Timer for All Rounds**
- [ ] "Max Draft Length" counts the one Round Time only, with **One Timer for All Rounds** (W-20). The duration in words gives "0 seconds" and "1 minute" (W-34): use the pipe of ticket 06f (TIMES-08)
- [ ] The save button is disabled while the form is invalid (W-18, TIMES-09)
- [ ] A save goes to the previous route (W-06: TIMES-03, TIMES-07)
- [ ] A Complete Draft gives the warning toast "Draft is already completed" and goes to the previous route (W-06, W-14: TIMES-06)
- [ ] The loading and error indicators show (W-24, TIMES-13)
- [ ] A Commissioner of another Draft goes to the Draft index (W-02, TIMES-12), with the guard of ticket 07a
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. TIMES-11 (a guard, W-01) already passed in ticket 04 and is not marked yet
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
