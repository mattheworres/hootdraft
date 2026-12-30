# 05: Group Dependabot pull requests

**What to build:** Dependabot opens fewer pull requests. Each week it opens at most one pull request for the small PHP updates and one for the small `/client` updates. Security updates are grouped per folder and open at once. Other major versions stay one pull request each, and Angular majors come together in one pull request. Dependabot ignores the AngularJS client (`/`) completely, security updates too.

**Blocked by:** none

**Status:** completed

**Facts (2026-12-29):**

- `.github/dependabot.yml` had one `npm` entry for `/client` with two groups: `angular` and `angular-security`
- The new config has four entries: `composer` `/`, `npm` `/client`, `npm` `/e2e`, and `npm` `/`
- In `/client`, minor and patch updates are one group, `client`. Angular majors are the group `angular-major`
- In `/client`, `bootstrap` major and `typescript` major and minor are ignored. The Bootstrap reason: the rewrite keeps the look of Bootstrap 3. The TypeScript reason: Angular 22 accepts `>=6.0 <6.1` only, see ticket 04
- The `/e2e` entry uses `open-pull-requests-limit: 0`, so only security updates open pull requests there
- The `/` entry (AngularJS) has `open-pull-requests-limit: 0` and `ignore: dependency-name: '*'`. Without the ignore, Dependabot still opens security pull requests there, for example #146 and #147
- Every entry keeps `schedule: interval: weekly`
- GitHub checks the file for real only after the merge
- `.github/dependabot.yml` was already off-style for `prettier --check` in the repo before this change (single quotes in `.prettierrc`). The change formats the whole file

- [x] `.github/dependabot.yml` has the four entries and the groups and ignore rules
- [x] Each `open-pull-requests-limit: 0` entry has a comment above it that says why. The `/` entry ignores everything, as Matt asked
- [x] The YAML parses (`js-yaml` from the maintainer's `node_modules`, read-only). Output: `yaml ok; updates: composer / | npm /client | npm /e2e | npm /`
- [x] Prettier accepts the file: `client/node_modules/.bin/prettier --check .github/dependabot.yml` reports "All matched files use Prettier code style!"
- [x] Ticket 04: `## Comments` says that Dependabot ignores TypeScript minor and major versions now, and that this rule goes away with that ticket
- [x] `hoot terms`
- [x] A commit message as in `docs/writing-style.md`, sent to the reviewer

## Comments

**Not run in the Lodge:** the Edge and PHPUnit checks (CI). GitHub checks the Dependabot groups only after the merge.

**Ticket 04 link:** the TypeScript `ignore` rule blocks Dependabot's TypeScript 7 pull request until ticket 04 is done. Remove the rule then.
