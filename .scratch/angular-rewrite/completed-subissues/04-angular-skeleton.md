# 04: Angular skeleton

**What to build:** The new Angular project in `client/` with everything that the feature phases share. See `AngularRewrite.md`, Section 2 and Section 3, phase 4, and `docs/adr/0004-angular-client-architecture.md`.

**Blocked by:** 02

**Status:** completed

- [x] Confirm the latest stable Angular and TypeScript on angular.dev, then `ng new` in `client/`: standalone, zoneless, strict, Less, Vitest. `app-new/` no longer exists, so there is nothing to delete
- [x] Only the permitted packages: Angular, Angular CDK, NgRx SignalStore, RxJS. The maintainer approved three more: `bootstrap@3.4.1` and `font-awesome@4.7.0` (Less and fonts only), and the dev tooling of the Angular CLI's own scaffold (angular-eslint, eslint, typescript-eslint, Vitest, jsdom, Prettier, and `less` for the Less build)
- [x] The existing Less files and Bootstrap 3.4.1 CSS and Font Awesome 4.7 load unchanged. No jQuery and no Bootstrap JavaScript. The Less files are copied byte for byte to `client/src/styles/`, except one line of `style.less`: the import of the animate.less bower package is now `animations.less`, which holds the only rules that the styles use (`bounceInDown` and its body rule). The toastr CSS moved to `client/src/styles/legacy.css`
- [x] Routes for all 26 URLs, lazy-loaded, with placeholder components, and the guards for Commissioner and Admin routes (W-01, W-03), and the fallback to `/home` (W-05). Not done: W-02 (a Commissioner on the Draft of another user goes to the Draft index), which needs the Draft data of the draft store in Phase 6
- [x] API layer: typed functions for the API routes (all but `GET /commish` and the status route `GET /`, which no screen uses), types that mirror the API fields exactly, and the mapping to client types that use `GLOSSARY.md` terms. Send the `X-Requested-With` header and the Draft Password header. The errors in an array are read (W-04)
- [x] Login session store (SignalStore): `/me` on start, login, logout, and the 401 handling that routes to `/login`
- [x] Shared widgets that output the Bootstrap 3 markup: navigation bar, modal, confirm prompt, toast messages, loading indicator, tooltip, dropdown
- [x] Unit tests (Vitest, test-first) for the session store and the mapping. `npm test` in `client/`: 27 passed
- [x] The Docker box and the E2E stack serve the new client beside the AngularJS client
- [x] CI runs `ng lint`, `ng test` and `ng build`, and runs the migrated inventory rows against the new client. The workflow is written but has not run on GitHub yet. The new-client run leaves out `--project=helpers` on purpose: the helper tests check `e2e/helpers/`, not a client, and already run once with Chromium on AngularJS. **Update by maintainer**: CI run passed while running `lint`, `test`, and `build`.
- [x] The screenshot report in CI compares the new client: remove `SCREENSHOT_NEW_URL` from `.github/workflows/ci.yml` and the sentences about it from the CI section of `e2e/README.md`
- [x] No component subscribes to an Observable
- [x] Added by maintainer after review: two widgets beyond the seven listed, for parity with the AngularJS client: the footer bar (`shared/footer-bar`) and the working modal (`shared/modal/working-modal`)
- [x] Added by maintainer after review: the new client's E2E runs write to `e2e/test-results-angular/` and `e2e/playwright-report-angular/`, so `bin/check-e2e-fresh` reads only the AngularJS run. `E2E_ALL_ROWS=1` turns off the filter to the Migrated rows, to try a row before it is marked
- [x] Added by maintainer: survey and determine best set of ESLint rules to implement, including rules that help map to the stats that CodeScene pays attention to for its scores.

## Comments

Agent hand-off, 2026-12-15:

- Versions confirmed on angular.dev: Angular 22.3 needs TypeScript `>=6.0 <6.1` (6.0.x, not the newer 7.0) and Node.js 22 or 24.
- `npx playwright test --project=chromium --project=helpers` in `e2e/` (AngularJS): 368 passed.
- `E2E_CLIENT=angular E2E_ALL_ROWS=1` with the navigation and guard rows (NAV-01 to NAV-08, NAV-10, PROFILE-09, CREATE-12, EDIT-09, TIMES-11, ADDPICK-13, EDITPICK-09, ADDTRADE-09, USERS-12, USERS-13, PRO-07, PRO-08, ADMSTATS-07, ADMSTATS-08): 20 passed, 2 failed. NAV-06 needs the Admin Users screen (Phase 8) and NAV-08 needs the Depth Chart screen (Phase 6). No row is marked Migrated: Phase 5 marks the first.
- `ng lint`, `ng test` (27 passed), and `ng build` pass in `client/`.
- Open for Phase 5: the new client has no reCAPTCHA site key yet. The AngularJS client reads it from the generated `js/dev.js`. The "Invite A Friend" link does nothing until Phase 5 builds its dialog.

Agent hand-off, ESLint rules:

- `client/eslint.config.js` is type-aware (`recommendedTypeChecked`) and adds the complexity limits (`complexity` 10, `max-depth` 3, `max-params` 4, `max-lines-per-function` 60, `max-statements` 20, `max-lines` 500, template cyclomatic 5), the signal and modern-API rules of angular-eslint, and the small template rules. Specs are exempt from the function-length and statement limits.
- Not enabled: `prefer-ngsrc` (one static logo image), `member-ordering`, `explicit-member-accessibility`, `no-call-expression`, `i18n`, `no-magic-numbers`, `strict-boolean-expressions`.
- Behavior change: `confirm()` keeps an empty-string title or button text instead of the default (`??` replaces `||`).
- `ng lint`, `ng test` (27 passed) and `ng build` pass. The whole Chromium E2E suite passes (368). CodeScene safeguard passes.
