# 04: TypeScript 7 in the new client

**What to build:** The new client uses TypeScript 7. It replaces the Dependabot pull request #167.

**Blocked by:** the Angular project (outside this repository): no Angular release supports TypeScript 7 yet

**Status:** needs-info

**Facts (2026-12-28):** The newest `@angular/compiler-cli` (22.3.4) and `@angular/build` (22.3.2) accept TypeScript `>=6.0 <6.1` only. #167 wants 7.1.2, and `npm ci` fails with `ERESOLVE`.

- [ ] Find out if and when the Angular team plans to support TypeScript 7: their roadmap, release notes, and issues. Write the answer and the links under `## Comments`. If the support comes with a new major version of Angular, that update is a ticket of its own, and it blocks this one
- [ ] The rest of this ticket is planned after that answer. It includes `typescript-eslint` and `angular-eslint`, which must support TypeScript 7 too

**How to check:** `npm view @angular/compiler-cli peerDependencies`

## Comments

- 2026-12-29 (Dependabot groups, ticket 05): `.github/dependabot.yml` ignores TypeScript major and minor versions in `/client`, so Dependabot opens no pull request for them. Remove that `ignore` rule for `typescript` when this ticket is done, or it blocks the TypeScript 7 pull request.
