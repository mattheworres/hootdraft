# 05c: Lost password, Reset, and invite setup

**What to build:** Route group 5C of `docs/flow-inventory.md`: `/lostPassword`, `/resetPassword`, and `/inviteSetup`. Part of ticket 05.

**Blocked by:** 05b

**Status:** ready-for-agent

- [ ] Lost password screen with reCAPTCHA
- [ ] Reset screen: the Reset Key check, the "Bad Reset Key" panel, and the form
- [ ] Invite setup screen, with the same checks
- [ ] A logged-in viewer who opens one of these routes goes to the previous route (`anonymousGuard`)
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Login and register submit their forms in the same way (`inProgress`, the working modal, clear the toasts, await the store). If a form of this route group copies it, move the steps to a shared helper that each form calls (05b review, finding 1)
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a write-up of what changed and of each remaining screenshot difference. The reviewer puts it in the pull request description
