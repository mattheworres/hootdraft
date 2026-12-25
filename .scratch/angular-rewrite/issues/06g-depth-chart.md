# 06g: Depth Chart

**What to build:** Route group 6F of `docs/flow-inventory.md`: `/draft/:draft_id/depth_chart`. Part of ticket 06.

**Blocked by:** 06b

**Status:** ready-for-agent

- [ ] The Depth Chart, which uses the whole screen, with drag and drop through the Angular CDK
- [ ] A Draft without Depth Charts goes to the Draft index (W-30, DEPTH-09)
- [ ] A Setting Up Draft gives a warning toast and goes to the previous route (W-06, DEPTH-01)
- [ ] The loading and error indicators show (W-24, DEPTH-11)
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. DEPTH-10 is a multi-viewer row
- [ ] Mark NAV-08 (the footer hides on the Draft Board and the Depth Chart). It needs ticket 06d too: if 06d is not complete, leave NAV-08 for 06d
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
