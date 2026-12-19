# 05: Authentication and home

**What to build:** The authentication screens and the home page in the new client. See `AngularRewrite.md`, Section 3, phase 5.

**Blocked by:** 04

**Status:** completed

**Sub-tickets:** `05a-login-session-and-navigation`, `05b-register-and-email-link`, `05c-lost-password-reset-and-invite-setup`, `05d-profile`, `05e-home`

**Note:** One pull request for each route group of the inventory.

- [x] Login, register (with reCAPTCHA at its current version), the email link screen (`/verify`), lost password, Reset, invite setup, profile
- [x] The messages for an Email Unverified user and for a Disabled user match the API behavior
- [x] Home page: the Draft table with sort, the filter dropdown and typeahead, the reset button, and the saved table state
- [x] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [x] Unit tests for store logic
- [x] The inventory rows of each route group pass on the new client in four browsers and are marked as migrated, except the 11 rows in Comments, which need a screen of a later phase
- [x] Each pull request adds its screens to the screenshot report and reviews the differences. Follow "When you migrate a route group" in `e2e/README.md`
- [x] Before the commit, give the human reviewer a commit message that also serves as the pull request description, and state each remaining screenshot difference in the hand-off message. See step 4 of "When you migrate a route group" in `e2e/README.md`

## Comments

Verification, 2026-12-19, after pull request 157 (05e) merged into `develop`:

- Sub-tickets 05a to 05e are in `completed-subissues/`.
- 78 rows of phase 5 are marked as migrated. CI of pull request 157 (run 50524848893) ran them on the new client in each of the four browsers: 39 passed in each of the two shards. `composer check` and the lint, test, and build of the new client passed.
- The screenshot report has each screen of phase 5. In the CI of pull request 157, two captures timed out: "Register, Registration Almost Complete" and "Lost Password, Reset Password Email Sent". They passed in the CI of 05d and started to fail with pull request 156.

Rows of phase 5 that need a screen of a later phase. They stay unmigrated here:

- LOGIN-03, LOGIN-04, LOGIN-13, NAV-08, REG-09, VERIFY-04, LOST-05, RESET-06, INVITE-06, PROFILE-02: a Draft screen (ticket 06). 05d did not list PROFILE-02 in its ticket, only in its commit message.
- NAV-06: the Admin Users screen (ticket 08)
