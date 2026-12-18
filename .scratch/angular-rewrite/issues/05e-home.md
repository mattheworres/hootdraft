# 05e: Home

**What to build:** Route group 5E of `docs/flow-inventory.md`: `/` and `/home`. Part of ticket 05.

**Blocked by:** 05a

**Status:** ready-for-agent

- [ ] Home page: the Draft table with sort and pager, the filter dropdown and typeahead, the reset button, and the saved table state
- [ ] A loading indicator while the Draft list loads (W-24)
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
