# 05c: Lost password, Reset, and invite setup

**What to build:** Route group 5C of `docs/flow-inventory.md`: `/lostPassword`, `/resetPassword`, and `/inviteSetup`. Part of ticket 05.

**Blocked by:** 05b

**Status:** completed

- [x] Lost password screen with reCAPTCHA
- [x] Reset screen: the Reset Key check, the "Bad Reset Key" panel, and the form
- [x] Invite setup screen, with the same checks
- [x] A logged-in viewer who opens one of these routes goes to the previous route (`anonymousGuard`)
- [x] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [x] Login and register submit their forms in the same way (`inProgress`, the working modal, clear the toasts, await the store). If a form of this route group copies it, move the steps to a shared helper that each form calls (05b review, finding 1)
- [x] Unit tests for store logic, written test-first
- [x] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. Done for all rows but the three in Comments
- [x] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [x] Before the commit, give the human reviewer a write-up of what changed and of each remaining screenshot difference. The reviewer puts it in the pull request description

## Comments

Rows of 5C that need a screen of a later phase. They stay unmigrated here, and ticket 06 marks them:

- LOST-05, RESET-06, INVITE-06: a Draft screen. A temporary test with `/home` as the previous route passed on the new client for all three routes, with no `checkResetKey` request.
