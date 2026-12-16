# 05b: Register and email link

**What to build:** Route group 5B of `docs/flow-inventory.md`: `/register` and `/verify`. Part of ticket 05.

**Blocked by:** 05a

**Status:** ready-for-agent

- [ ] Register screen with reCAPTCHA at its current version. Give the new client the site key: the AngularJS client reads it from the generated `js/dev.js`
- [ ] The email link screen at `/verify`, with its working modal and the "Unable to Verify Your Email" panel
- [ ] A logged-in viewer who opens either route goes to the previous route (`anonymousGuard`), with no API request
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic, written test-first
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated
- [ ] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a write-up of what changed and of each remaining screenshot difference. The reviewer puts it in the pull request description
