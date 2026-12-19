# 08a: Users

**What to build:** Route group 8A of `docs/flow-inventory.md`: `/admin/users`. Part of ticket 08.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Users: the table with its column filters, sort, and pager, and the "Edit User" dialog with Enabled and Disabled, and delete
- [ ] The **Enabled?** filter shows the Disabled users for "No" (W-47, USERS-02)
- [ ] Each validation message of "Edit User" shows after the field loses focus (W-17, USERS-08)
- [ ] "Edit User" edits a copy, so **Cancel** keeps the row as it was, and a delete removes the row of that user (W-26: USERS-09, USERS-10)
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. USERS-11 is a multi-viewer row. USERS-12 and USERS-13 (a guard, W-03) already passed in ticket 04 and are not marked yet
- [ ] Mark the row that ticket 05a left unmigrated: NAV-06
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message
