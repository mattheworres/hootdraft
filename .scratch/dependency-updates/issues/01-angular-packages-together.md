# 01: Update all Angular packages together

**What to build:** The new client uses the newest 22.x release of each Angular package, updated in one change. It replaces the Dependabot pull requests #164 and #169, which fail because each updates one package alone. Dependabot then keeps the Angular packages together in one pull request.

**Blocked by:** none

**Status:** completed

**Facts (2026-12-28):**

- The framework packages (`common`, `compiler`, `compiler-cli`, `core`, `forms`, `platform-browser`, `router`) need each other in exactly the same version. `client/package-lock.json` has 22.3.3, the newest is 22.3.4
- `@angular/build` and `@angular/cli` have their own version: 22.3.1 now, 22.3.2 is the newest. `@angular/cdk` is already the newest, 22.3.5
- `@ngrx/signals` 22.0.1 accepts Angular `^22.0.0`. TypeScript stays at `~6.0.2`: see ticket 04
- `.github/dependabot.yml` has no groups

- [x] The release notes from 22.3.3 to 22.3.4, and of `@angular/build` and `@angular/cli` 22.3.2, are read. A change that touches our code is named in the hand-off
- [x] `client/package.json` asks for the new version of each package above as its minimum, and `client/package-lock.json` has it. `npm install --package-lock-only` makes the lock file without a change to `node_modules`
- [x] The lock file changes only the Angular packages and what they need. Each other change is explained in the hand-off
- [x] `npm ci` works without `--force` or `--legacy-peer-deps`, and there are no `overrides`
- [x] `.github/dependabot.yml` has a group for `@angular/*` in `/client`, so that one pull request updates them all. Major versions are not in the group
- [x] Client lint, unit tests, and build pass
- [x] The hand-off runs pass on both clients
  - `hoot e2e --whole` (AngularJS and helpers), run 1228-185231-5f4d: passed, 375 as expected, 0 failed, 0 flaky
  - `hoot e2e --client angular` (new client), run 1228-184705-b057: passed, 107 as expected, 0 failed, 0 flaky
  - After these runs, only a comment in `.github/dependabot.yml` changed
- [x] Before the commit, give the human reviewer a commit message

## Comments

**Release notes** ([Angular 22.3.4](https://github.com/angular/angular/releases/tag/v22.3.4), [Angular CLI 22.3.2](https://github.com/angular/angular-cli/releases/tag/v22.3.2)): no change touches our code.

- The `forms` fixes cover `SignalFormControl`, `min`, `max`, and `pattern`. We use none of them.
- The `toSignal` fix applies to `requireSync`, which we do not pass.
- We do not use the router error boundaries or `NgOptimizedImage`.
- The `@angular/build` fixes apply custom build conditions, and also change the defaults: the `unit-test` builder now replaces Vitest's default conditions, and the dev server passes explicit ones. We use both builders. The unit tests pass on 22.3.2 (186 tests). `ng serve` did not run.

**Lock file:** besides the packages above, only `@angular-devkit/architect`, `@angular-devkit/core`, `@angular-devkit/schematics`, and `@schematics/angular` change. `@angular/build` and `@angular/cli` need their new versions. No package is added or removed.

**Dependabot:** there is a second group, `angular-security`, because a group without `applies-to` covers version updates only. A major version still opens one pull request for each package.

**Not run in the Lodge:** Edge and PHPUnit (CI), and the CodeScene Code Health check (not connected).

**Commit message:**

```text
Angular: dependency-updates 01 update all packages together

The new client uses the newest 22.x Angular packages, in place of
Dependabot pull requests #164 and #169.

- Dependabot groups Angular minor and patch updates: one pull request for
  version updates, one for security updates.

Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>
```
