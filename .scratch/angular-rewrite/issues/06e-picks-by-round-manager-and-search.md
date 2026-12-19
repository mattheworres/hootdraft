# 06e: Picks by Round, Picks by Manager, and search

**What to build:** Route group 6D of `docs/flow-inventory.md`: `/draft/:draft_id/picks/round`, `/draft/:draft_id/picks/manager`, and `/draft/:draft_id/search`. Part of ticket 06.

**Blocked by:** 06b

**Status:** ready-for-agent

- [ ] Picks by Round and Picks by Manager, with the Round and Manager choice
- [ ] Each row of Picks by Manager shows the name of the chosen Manager (W-42)
- [ ] One request for the Round Picks and one for the Picks of a Manager on load, and one toast for an API error (W-43). The loading and error indicators show (W-24, ROUND-05)
- [ ] Search, with the **Position** and **Team** lists showing "(all positions)" and "(all teams)" at load and after **Clear** (W-41). **Clear** removes the results (W-21)
- [ ] A second viewer sees new Picks after the next poll on each of the three screens (W-12)
- [ ] A Setting Up Draft gives a warning toast and goes to the previous route (W-06: ROUND-01, MANAGER-01, SEARCH-01)
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. ROUND-06, MANAGER-06, and SEARCH-10 are multi-viewer rows
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
