# 07b: Managers and Draft status changes

**What to build:** Route group 7B of `docs/flow-inventory.md`: the Commissioner parts of `/draft/:draft_id`, the Manager editor and the actions of the **Commissioner Toolbox**. Part of ticket 07.

**Blocked by:** 06c, 06d, 06e, 06f, 06g. STATUS rows open each public Draft screen after a status change

**Status:** ready-for-agent

- [ ] Managers: add, add many, reorder (drag and drop through the Angular CDK), edit, delete
- [ ] The loading and error indicators of the Manager editor show (W-24, MGR-16)
- [ ] Draft status changes from the Draft index and from the **Commissioner Toolbox** on each Draft route: start, reset, and the other Commissioner actions, with their confirm prompts
- [ ] The close button (×) of the confirm prompt closes it, the same as **Cancel** (W-10, STATUS-08)
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
