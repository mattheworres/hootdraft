# 03: The code is ready for google/recaptcha 2

**What to build:** Our code works with version 1.5 and version 2 of `google/recaptcha`. After the merge, a rebase of the Dependabot pull request #163 (comment `@dependabot rebase`) passes, and the maintainer merges it.

**Blocked by:** none

**Status:** awaiting-human-review

**Facts (2026-12-28),** from the 2.0.0 to 2.4.0 release notes and our code:

- `RequestMethod::submit()` must declare `: string`. `FakeGoogle` in `tests/Unit/Domain/RecaptchaVerifierTest.php` does not. This is the one error that CI shows. CI stopped there, so PHPUnit did not run with version 2 yet
- `ReCaptcha::verify()` no longer accepts null as the response. `RecaptchaVerifier` already casts it to a string
- From 2.4.0, a successful answer can have error codes too. `RecaptchaVerifier` checks `isSuccess()` first, so this is fine
- We do not use the removed `Curl` and `Socket` classes, and we do not mock `Response`
- Version 2 needs PHP 8.4 or newer. We need 8.5.12

- [x] `FakeGoogle::submit()` declares `: string`
- [x] The facts above are checked against the code again. Anything else that version 2 breaks is fixed here, or reported if it cannot work with both versions
- [x] `composer.json` and `composer.lock` do not change: #163 does that
- [ ] PHPStan and the glossary check pass. PHPUnit passes in CI
- [x] Before the commit, give the human reviewer a commit message
- [ ] After the rebase of #163, its CI passes, PHPUnit included
- [ ] After #163 is deployed, the maintainer registers or resets a password once on the real site: E2E and CI never ask the real Google
