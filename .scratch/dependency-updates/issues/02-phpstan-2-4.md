# 02: The code passes PHPStan 2.4

**What to build:** PHPStan 2.4.1 finds one error, so the Dependabot pull request #161 fails. Remove its cause. After the merge, a rebase of #161 (comment `@dependabot rebase`) passes, and the maintainer merges it.

**Blocked by:** none

**Status:** awaiting-human-review

**Facts (2026-12-28):** `src/Domain/Repositories/PickRepository.php:326`, in `LoadRoundPicks`: "Loose comparison using != between HootDraft\Domain\Entities\Draft and null will always evaluate to true." The parameter is typed `Draft $draft`, so it is never null.

- [x] `LoadRoundPicks` no longer compares `$draft` with null. What it returns does not change
- [x] No entry in `phpstan.neon` and no ignore comment is added
- [x] `composer.json` and `composer.lock` do not change: #161 does that
- [ ] PHPStan and the glossary check pass. PHPUnit passes in CI
- [x] Before the commit, give the human reviewer a commit message
