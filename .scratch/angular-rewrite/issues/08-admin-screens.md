# 08: Admin screens

**What to build:** Every screen under `/admin`. See `AngularRewrite.md`, Section 3, phase 8.

**Blocked by:** 05

**Status:** ready-for-agent

**Sub-tickets:** `08a-users`, `08b-pro-player-upload`, `08c-regenerate-draft-stats`. PRO-02 needs ticket 07d and ADMSTATS-02 needs ticket 06f: whichever ticket comes second marks the row

- [ ] Users: list, edit, Enabled and Disabled, delete
- [ ] Pro Player upload for a League (CSV file)
- [ ] Regenerate Draft Stats
- [ ] The inventory rows pass on the new client in four browsers and are marked as migrated
- [ ] Mark the row that ticket 05a left unmigrated: NAV-06
- [ ] Each pull request adds its screens to the screenshot report and reviews the differences. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message. See step 4 of "When you migrate a route group" in `e2e/README.md`
