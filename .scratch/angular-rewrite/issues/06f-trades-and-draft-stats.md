# 06f: Trades and Draft Stats

**What to build:** Route group 6E of `docs/flow-inventory.md`: `/draft/:draft_id/trades` and `/draft/:draft_id/stats`. Part of ticket 06.

**Blocked by:** 06b

**Status:** ready-for-agent

- [ ] Trades, and a second viewer sees a new Trade after the next poll
- [ ] Draft Stats for a Complete Draft
- [ ] Trades for a Setting Up Draft, and Draft Stats for a Draft that is not Complete, give a warning toast and go to the previous route (W-06). Draft Stats for an In Progress Draft says "Draft is not complete yet" (W-14, STATS-02)
- [ ] A duration in words gives "0 seconds" and "1 minute" (W-34, STATS-03). Tickets 07c and 08c use the same pipe
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic and the duration in words, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. TRADES-05 is a multi-viewer row
- [ ] If ticket 08c left ADMSTATS-02 unmigrated, mark it
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
