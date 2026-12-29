# 06c: Draft index

**What to build:** Route group 6B of `docs/flow-inventory.md`: `/draft/:draft_id` for Setting Up, In Progress, and Complete. Part of ticket 06.

**Blocked by:** 06b

**Status:** completed

- [x] The Draft index for each Draft status, with the Draft Order, the last and next Picks, and the Round Picks of a Complete Draft
- [x] The Commissioner actions show for the Commissioner and for an Admin. Their flows are ticket 07b
- [x] The loading and error indicators show (W-24, INDEX-11)
- [x] A second viewer sees each change after the next poll. After a reset, the second viewer gets the Setting Up view with the Draft Order (W-39, INDEX-16)
- [x] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [x] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. INDEX-12 to INDEX-17 are multi-viewer rows
- [x] The rows that ticket 06b left for this screen pass and are marked as migrated: DRAFT-09, DRAFT-12, PW-02, PW-07, PW-08, and LOGIN-04. LOGIN-04 needs the **Enter Pick** link
- [x] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message

## Comments

While a Round loads, the new client hides the old Picks and shows "Loading the round, hold on."; the pager stays. AngularJS means to do the same, but its flag never arrives, so it keeps the old Picks (W-24). Approved as built in the 06c review.

**Started** and **Ended** show the viewer's own time zone. AngularJS shows the UTC time with no zone named. The maintainer approved the change on 2026-12-29 (W-51).
