# 02x: API and application hardening

**What to build:** Fixes that make the API safe to face the internet once the new client is live. The list comes from a repo-wide check on 2026-12-11 and from the Scrutinizer inspection of `develop` (`4f911309`, 111 issues).

**Blocked by:** 02a

**Status:** completed

## The API freeze

`AngularRewrite.md` Section 2.1, item 11 freezes the API: same URLs, same response shapes. Each item in "Fix" keeps the URLs and the shapes, and changes only message text, status codes the client does not read, or configuration. Each item in "Decide" changes behavior that a client or a user can see, so only the maintainer can approve it. Record each change under "Known compromises" in `AngularRewrite.md`, as for 02v.

## Fix

- [x] **Dependency advisories.** `composer audit` reports 38 advisories:
  - PHPMailer below 7.4.0: header injection through the Priority and MIME type properties, and five more advisories.
  - Symfony below 8.1.12: `filesystem`, `http-kernel`, and `yaml` are rated high; `framework-bundle`, `http-foundation`, `routing`, `security-core`, and `security-http` are rated medium.
  - Twig below 3.31.1: low or medium, and limited to the sandbox, which the email templates do not use.

  Update them. `composer check` and the E2E suite must pass.
- [x] **Exception text in responses.** About 30 `catch` blocks in `src/Domain/Services/` put `$e->getMessage()` into `errors`, for example `DraftService.php:90`, `ManagerService.php:32`, and `PickService.php:36`. PDO throws on errors, so a database failure sends the SQLSTATE, the table names, and the column names to the browser.
  - Log the exception, and return a fixed message for the action, as Draft create does (`PHP8Rewrite.md`, 4.3).
  - Keep the messages that validation errors build on purpose.
  - A functional test forces a PDO failure, checks that the response holds no `SQLSTATE`, and checks that the log holds it.
- [x] **Rate limits.** `symfony/rate-limiter` is not installed. `PHP8Rewrite.md` says: "add it before this faces the internet".
  - Add `login_throttling` to the `json_login` firewall.
  - Add limits for `/register`, `/lostPassword`, `/emailVerification`, `/checkResetKey`, `/resetPassword`, and `/commish/user/invite`, and for wrong Draft Password attempts, which carry the `X-PhpDraft-DraftPassword` header.
  - A limited request gets a 429 with the usual `errors` shape.
  - The limits come from env settings, so the E2E stack can set high ones. The API still knows nothing about tests (Section 2.3, item 5).
- [x] **Trusted proxies.** `framework.trusted_proxies` is not set. Behind a proxy that ends TLS, the cookie does not get the `Secure` flag, and the rate limits see the proxy's address in place of the client's.
  - Read the setting from an env setting that is empty by default, and document it in `.env`.
  - Do not use the `private_ranges` shortcut (CVE-2026-121619) until Symfony is updated.
- [x] **Production logging.** `config/packages/monolog.yaml` logs at `debug` in every environment, to one file that never rotates. Add a `when@prod` block: `fingers_crossed` at `error` around a `rotating_file` handler.
- [x] **Unsafe production settings.** With `APP_ENV=prod`, refuse to boot when `APP_SECRET` is empty. Log a critical message at boot when `RECAPTCHA_SECRET` is empty (the check already fails each request).
- [x] **Cache location.** `CACHE_PATH=/tmp` is the default. The cache files hold whole Draft rows, Draft Passwords included, in a folder that other users on the host can share. Make `var/cache/drafts` the default, and limit the files to the PHP user.
- [ ] **CI actions on Node.js 20.** Built, but not verified: see the note under "Work done". Each browser job of the 02w run ends with this warning: "Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24: actions/download-artifact@v6."
  - Move `actions/download-artifact` in `.github/workflows/ci.yml` from v6 to v8, the latest. v7 moved it to Node.js 24. v8 is an ESM rewrite, and it fails the run when the hash of a download does not match. Neither changes how CI uses it.
  - Each other action in `ci.yml` already runs on Node.js 24, as of 2026-12-11.
  - A pull request run must end with no Node.js 20 warning.

## Decide

Each item needs the maintainer's choice before work starts. Write the choice next to the item.

- [x] **Depth Chart writes.** `PUT /draft/{id}/pick/{pick_id}/depth_chart/{position_id}` is open to anyone who can view the Draft, while it is In Progress and for ten minutes after it ends. `PHP8Rewrite.md` 4.4 says: "Decide this before the API faces the internet." The choices are Commissioner only (the Depth Chart screen changes for viewers), or keep it open and rate-limit it **Decision**: keep it open and rate-limit it.
- [x] **Draft Password storage.** The column holds plain text. The API compares it with `hash_equals`, which is fine. A hash would mean the edit screen can no longer show the password. That is a client change and a migration. **Decision**: keep it unhashed, but let's make a note to ensure we very clearly denote this to users, so they don't put anything sensitive there.
- [x] **Invitations.** Any Commissioner can make the server email any address with `POST /commish/user/invite`. A rate limit caps the volume. The other choice is Admin only. **Decision**: we definitely need to rate limit this to ensure a reasonable amount of requests can be served.
- [ ] **Legacy password hashes.** Decision recorded, but not built: see the note under "Work done". Accounts that have not logged in since the PHP rewrite still hold the sha512 hash. Pick a date after relaunch, then clear those hashes and make the users perform a Reset. **Decision**: starting day 1, we'll allow them to keep the same account, but will need to log in and re-verify their email.
- [x] **A missing Draft is a 500.** `PHP8Rewrite.md` 4.1 kept this 1:1 with the old API (`DraftReadTest::testMissingDraftIsAServerErrorLikeTheOldApp`). The client does not depend on it. A 404 is correct. **Decision**: fix this and denote where appropriate (this is one of those exceptions to the freeze).
- [x] **`sort_ascending=false` sorts ascending.** It is a PHP `(bool)` cast. `PHP8Rewrite.md` 4.4 kept it 1:1, and the client never sends `false`. **Decision** lol this is just a dumb bug, let's fix it bc correctness.

## Static analysis

Scrutinizer issues on `develop`, checked against the code:

- [x] `Admin/ProPlayerController.php:47`: `$file` can be null when it reaches `ProPlayerService::Upload()`. The validator refuses a null file first, so this is safe today. Narrow the type in the controller.
- [x] `DraftService.php:49` and `:79`: `$depthChartModel` can be null when it reaches `DepthChartPositionRepository`. Check the path, and guard it or narrow the type.
- [x] Names that are probably wrong: `Draft::positions` against the `@property sports_positions` docblock (`DraftRepository.php:157`, `:449`), `Pick::position_eligibility` (`PickRepository.php:121`), and `TradeAsset::player_id` (`TradeRepository.php:74`). Check each against the table and the JSON, then fix the docblock or the property.
- [x] Small fixes:
  - The dead assignments at `ManagerRepository.php:126` and `PickRepository.php:209`.
  - The unused `$draft` parameter at `PickService.php:160`.
  - The loose `strpos` check at `ProPlayerService.php:43`.
  - The conditions that are always true or always false at `DepthChartPositionValidator.php:63` and `PickValidator.php:83`. Only `PickValidator.php:83` changed. `DepthChartPositionValidator.php:63` was checked and left as it is, because its conditions are correct.
- [ ] False positives. Partly done: see the note under "Work done". Silence them with docblocks, or with a `.scrutinizer.yml` filter, so that the next real issue shows:
  - 69 dynamic properties: 57 on `HootDraftResponse`, which has `#[\AllowDynamicProperties]`, and 12 on `Draft`.
  - 21 `setFetchMode(PDO::FETCH_CLASS, X::class)` calls.
  - `Kernel.php` with `MicroKernelTrait`.
  - `LoginUserValidator.php:317`. The interface `verify()` takes two arguments, but the hasher in use (`MigratingPasswordHasher`) takes the salt too, so legacy hashes verify correctly.
- [x] Raise PHPStan from level 1. Go one level at a time, with a baseline file for the old code, and say in the ticket where it stops. **Decision**: Let's aim for level 5, and then let's assess 6 and beyond for status, either to tackle now or leave for the future.

## Checked and fine

Nobody needs to check these again:

- Each query uses prepared statements. The one sort direction that the code joins into the SQL (`PickRepository.php:324`) is whitelisted.
- Each `/commish/draft/{id}` route has the `commishEditableDraft` check. A Manager, Pick, or Trade ID is checked against the Draft in the URL.
- State-changing requests need `X-Requested-With`, and the session cookie is HttpOnly and SameSite=Lax.
- Email Verification Keys and Reset Keys come from `random_bytes`: 96 bits.
- `ApiExceptionListener` hides the message of an unexpected error when `APP_DEBUG=0`.
- nginx serves only an allow list, and denies dotfiles.
- `npm audit` in `e2e/`: no advisories.

## Not in scope

- The Content Security Policy, the security headers, and `composer audit` and `npm audit` in CI: ticket 10.
- The root `yarn audit` (430 advisories, AngularJS build): ticket 09 deletes those packages.
- API field renames and Mercure: `AngularRewrite.md` Section 4.

## Work done

- `composer check`: 343 tests, PHPStan level 5 with no errors in `src/`, no glossary violations. `composer audit`: no advisories (Symfony 8.1.14 and some 8.2 components, PHPMailer 7.5.0, Twig 3.31.1).
- E2E, `npx playwright test --project=chromium --project=helpers` in `e2e/`: 365 passed. The E2E stack sets the `RATE_LIMIT_*` settings high in `e2e/stack/e2e.env`. The `docker-compose.yml` dev stack does not, so a dev login limit of 5 applies there: set the values in `docker/.env` to raise them.
- Not verified here: that a pull request run of `ci.yml` ends without the Node.js 20 warning. `actions/download-artifact` is now v8. Tick the box after the first pull request run.
- Exception text: `UserFacingException` marks the messages written for the client. Any other exception is logged and the response holds a fixed message (`ReportsFailures`). Test: `ManagerTest::testADatabaseFailureReachesTheLogAndNotTheResponse`.
- Rate limits: `RateLimitListener` (route default `_rate_limit`), `DraftViewableCheck` (wrong Draft Passwords, counted for each client address and Draft; over the limit, every password for that Draft is refused, the right one too; a public Draft, its owner, an Admin, and a request without a password are never refused), and `login_rate_limiter` for the firewall. `login_throttling` cannot read env settings in its own options, so it uses a custom limiter. Test: `RateLimitTest`.
- Production settings: `Kernel` refuses to boot without `APP_SECRET`. A cache warmer (`RecaptchaSecretCheck`) logs the critical message for an empty `RECAPTCHA_SECRET` when the container is built: during the deploy's `cache:warmup`, or on the first request after a cache clear. It does not log on every request. Each failed reCAPTCHA check is still logged by `RecaptchaVerifier`.
- Trusted proxies: `composer.lock` now holds Symfony 8.1.14, which has the fix for CVE-2026-121619, so `private_ranges` can be used. `.env` says so.
- Legacy password hashes: the decision needs a relaunch step that marks those accounts Email Unverified. Nothing in the code does it. Recorded in `AngularRewrite.md` (Section 3, phase 10, and Section 5) and in `10-relaunch.md`.
- Draft Password storage: the client note is recorded in `AngularRewrite.md` and in `07-commissioner-screens.md`.
- PHPStan: level 5 is clean in `src/` and `tests/`, with no baseline. Level 6 reports about 670 errors, nearly all missing type declarations: a mechanical job for a later ticket.
- Scrutinizer: not run here. Fixed with code: the null `$file`, the null depth chart model, the docblock names, the dead assignments, the unused parameter, the loose `strpos`, the `PickValidator` condition, the `HootDraftResponse` and `Draft` dynamic properties, and the `verify()` call. `src/Kernel.php` is excluded in `.scrutinizer.yml`. Not changed: the 21 `setFetchMode` calls, and `DepthChartPositionValidator.php:63` (its conditions are correct).
- Commit: blocked for the agent (`CLAUDE.md`), so the work is uncommitted.
