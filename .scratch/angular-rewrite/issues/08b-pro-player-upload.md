# 08b: Pro Player upload

**What to build:** Route group 8B of `docs/flow-inventory.md`: `/admin/proplayers`. Part of ticket 08.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Pro Player upload for a League (CSV file), with the progress bar, the file size check, and the toasts
- [ ] "League is missing" shows below the **League** menu after an upload with no League (W-17, PRO-03)
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. PRO-07 and PRO-08 (a guard, W-03) already passed in ticket 04 and are not marked yet. PRO-02 checks the upload in the Pro Player search of the add Pick screen: if ticket 07d is not complete, leave PRO-02, and 07d marks it
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
