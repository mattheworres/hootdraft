# 05a: Login, session, and navigation

**What to build:** Route group 5A of `docs/flow-inventory.md`: the login screen, the navigation, and the "Invite New User" dialog. Part of ticket 05.

**Blocked by:** 04

**Status:** completed

- [x] Login screen at `/login`, with its validation messages, the **Show** switch, and the toasts for a refused login (Email Unverified and Disabled users get the API's answer)
- [x] A logged-in viewer who opens `/login` gets the "Already logged in" toast and goes to the previous route
- [x] "Previous route" is the last route that is not an auth route, and `/home` when none exists (W-06)
- [x] **Invite A Friend** opens the "Invite New User" dialog (INV-01 to INV-05)
- [x] The HTML layout matches the AngularJS templates, except for Angular-specific details
- [x] Unit tests for store logic, written test-first
- [x] The session check on start stops waiting after 10 seconds, so a `/me` that hangs cannot leave the routes with guards blank. The maintainer added this item to 05a during code review
- [x] Tab on `/login` follows the order of the screen, with no positive `tabindex` and no lint disable (W-49, LOGIN-15). The maintainer added this item to 05a during code review
- [ ] The inventory rows of this route group pass on the new client in four browsers and are marked as migrated. Done for all rows but the five in Comments: `E2E_CLIENT=angular npx playwright test` in `e2e/`: 103 passed, 1 skipped (LOGIN-15 on WebKit on macOS)
- [x] The screens are in the screenshot report and the differences are reviewed. Follow "When you migrate a route group" in `e2e/README.md`
- [x] Before the commit, give the human reviewer a write-up of what changed and of each remaining screenshot difference. The reviewer puts it in the pull request description

## Comments

Rows of 5A that need a screen of a later phase. They stay unmigrated here, and the ticket of that screen marks them:

- LOGIN-03, LOGIN-04, LOGIN-13, NAV-08: a Draft screen (ticket 06)
- NAV-06: the Admin Users screen (ticket 08)

Agent hand-off, 2026-12-16:

- `bin/e2e-remote` (AngularJS, Chromium and helpers): 370 passed.
- `E2E_CLIENT=angular npx playwright test` in `e2e/`: 103 passed, 1 skipped (LOGIN-15 on WebKit on macOS). `npm test` in `client/`: 52 passed. `npm run lint` and `npm run build` pass. CodeScene safeguard passes.

