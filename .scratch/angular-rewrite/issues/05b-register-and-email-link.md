# 05b: Register and email link

**What to build:** Route group 5B of `docs/flow-inventory.md`: `/register` and `/verify`. Part of ticket 05.

**Blocked by:** 05a

**Status:** awaiting-human-review

- [x] Register screen with reCAPTCHA at its current version. Give the new client the site key: the AngularJS client reads it from the generated `js/dev.js`
- [x] The email link screen at `/verify`, with its working modal and the "Unable to Verify Your Email" panel
- [x] A logged-in viewer who opens either route goes to the previous route (`anonymousGuard`), with no API request
- [x] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [x] If the reCAPTCHA script does not load, the register screen shows the toast "Unable to load the reCAPTCHA. Reload the page to try again." The AngularJS client says nothing. The maintainer added this item to 05b during code review
- [x] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. Done for all rows but the two in Comments
- [x] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [x] Before the commit, give the human reviewer a write-up of what changed and of each remaining screenshot difference. The reviewer puts it in the pull request description

## Comments

Rows of 5B that need a screen of a later phase. They stay unmigrated here, and ticket 06 marks them:

- REG-09, VERIFY-04: a Draft screen. A temporary test with `/home` as the previous route passed on the new client for `/register`, `/verify`, and `/verify/:email/:key`, with no API request.
