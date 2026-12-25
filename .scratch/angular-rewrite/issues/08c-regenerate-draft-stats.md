# 08c: Regenerate Draft Stats

**What to build:** Route group 8C of `docs/flow-inventory.md`: `/admin/stats`. Part of ticket 08.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] The table of Complete Drafts, with the search, the sort, the pager, and **Generate Stats**
- [ ] The Commissioner filter keeps only the Drafts of the chosen Commissioner, the same as the home page (W-27, ADMSTATS-05)
- [ ] The duration in words gives "0 seconds" and "1 minute" (W-34, ADMSTATS-02): use the pipe of ticket 06f
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. ADMSTATS-07 and ADMSTATS-08 (a guard, W-03) already passed in ticket 04 and are not marked yet. ADMSTATS-02 opens Draft Stats after the regeneration: if ticket 06f is not complete, leave ADMSTATS-02, and 06f marks it
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
