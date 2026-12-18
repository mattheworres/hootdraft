# 05: Authentication and home

**What to build:** The authentication screens and the home page in the new client. See `AngularRewrite.md`, Section 3, phase 5.

**Blocked by:** 04

**Status:** ready-for-agent

**Sub-tickets:** `05a-login-session-and-navigation`, `05b-register-and-email-link`, `05c-lost-password-reset-and-invite-setup`, `05d-profile`, `05e-home`

**Note:** One pull request for each route group of the inventory.

- [ ] Login, register (with reCAPTCHA at its current version), the email link screen (`/verify`), lost password, Reset, invite setup, profile
- [ ] The messages for an Email Unverified user and for a Disabled user match the API behavior
- [ ] Home page: the Draft table with sort, the filter dropdown and typeahead, the reset button, and the saved table state
- [ ] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [ ] Unit tests for store logic
- [ ] The inventory rows of each route group pass on the new client in four browsers and are marked as migrated
- [ ] Each pull request adds its screens to the screenshot report and reviews the differences. Follow "When you migrate a route group" in `e2e/README.md`
- [ ] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message. See step 4 of "When you migrate a route group" in `e2e/README.md`
