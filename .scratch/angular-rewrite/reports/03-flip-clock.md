# 03: Flip clock report

Prototype: `.scratch/angular-rewrite/flip-clock-prototype/` (Angular 22.3, zoneless, FlipClock 1.0.1). Delete it after the decision.
Wrapper: `src/app/pick-timer.ts`. Inputs: `seconds`. Methods: `start()`, `stop()`. Output: `timeUp`. Signal: `running`.
Scripts that produced the numbers below: `flip-clock-prototype/tools/`.

## Finding that changes the questions

`flipclock@1.0.1` lists `solid-js`, `goober` and `date-fns` as dependencies, but `dist/FlipClock.es.js` imports nothing. It contains a compiled-in copy of each. So:

- The three packages are never resolved at install or build time. Updating them changes nothing.
- A fix in `solid-js` reaches us only through a new FlipClock release (or our own rebuild).
- `npm audit` scans packages we do not ship, and cannot scan the code we do ship.

## Appearance

![comparison](03-flip-clock/appearance.png)

Same card design, same `Minutes` / `Seconds` labels, same dividers, same flip. At its default size, 1.0.1 is bigger (`--font-size: 4.5em`). The prototype sets `3.7em` to match 0.7.7.
The 0.7.7 screenshots are a standalone page (jQuery 2, `MinuteCounter`, the `board.less` wrapper rules), not the live board.

Two things the library does not do for you:

- The static stylesheet (`flipclock/dist/themes/flipclock.css`, 5.8 kB) must be added to the build. Without it the clock renders as an unstyled stack of digits.
- Labels over `Minutes` and `Seconds` need the `[mm]:[ss]` bracket syntax in the face value and a nested `labels` array. The array is mutated while rendering, so a new one is needed per clock.

## Zoneless

Passes. There is no `zone.js` (`typeof Zone === "undefined"`). Start, the flip, and "time is up" updating a signal all work in Chromium, Firefox and WebKit. A manual stop does not fire "time is up".

Hook behavior in 1.0.1 that the wrapper works around:

- `afterStart` fires on every tick, not once.
- `afterStop` fires before the last `afterInterval`.
- The wrapper detects the end from the counter reaching zero in `afterInterval`.

## Content Security Policy

Tested with `default-src 'self'; script-src 'self'; style-src 'self' 'nonce-…'`, no `unsafe-inline`.

| Case | Result |
| --- | --- |
| Default theme + the static stylesheet | Works. No violations. `goober` is never called. |
| Theme with a `css()` declaration (CSS-in-JS) | Blocked. `goober` appends a `<style id="_goober">` without a nonce. |
| Same, with `<style id="_goober" nonce="…"> </style>` already in `<head>` | Works. `goober` reuses the element. |

So the policy needs nothing extra if we use the static stylesheet. A custom CSS-in-JS theme needs the nonced `_goober` element (1.0.1 as published), or `window.__nonce__` with the fork below.
Angular itself needs two things under this policy: `ngCspNonce` on `<app-root>` for its component styles, and `optimization.styles.inlineCritical: false` (its default inlines a `media=print onload` stylesheet handler, which a strict `script-src` blocks). Both belong in ticket 04, not in the clock.

## Size

Production build, difference to the same app with a stub in place of the wrapper:

| | raw | gzip | brotli |
| --- | --- | --- | --- |
| JS | +31.2 kB | +11.0 kB | +9.9 kB |
| CSS | +5.8 kB | +1.2 kB | +1.1 kB |
| Total | +37.0 kB | +12.2 kB | +10.9 kB |

For comparison, 0.7.7 is 20.9 kB raw / 5.4 kB gzip (JS) and 9.7 kB / 1.6 kB (CSS), plus `angular-flipclock`, plus jQuery (85.6 kB raw / 29.8 kB gzip for jQuery 2.x), which the old app already loads.

## Dependencies (compiled into 1.0.1)

| | `solid-js` | `goober` | `date-fns` |
| --- | --- | --- | --- |
| Latest | 2.0.5 (2026-12-06); FlipClock wants `^1.9.9` | 2.2.0 (2026-11-28) | 4.4.0 (2026-05-29) |
| Unpacked size | 887 kB (v2); 1.06 MB (1.9.9) | 126 kB | 10.9 MB |
| Maintainers (npm) | 1 (`ryansolid`) | 1 (`cristianbote`) | 1 (`kossnocorp`) |
| Releases | 344 since 2018; 7 in 2025, 16 in 2026 | 112 since 2019; 2 a year | 138 since 2014; 4 in 2026 |
| Known advisories | GHSA-3qxh-p7jc-5xh6 (XSS, JSX fragments, high), fixed in 1.9.4 | none | none |

What FlipClock actually contains is a small part of each: the Solid reactive core and DOM template helpers, `goober`'s `css`, and a few `date-fns` functions. The advisory affects `< 1.9.4`; FlipClock's range starts at 1.9.9, but we cannot confirm the exact compiled-in version without a rebuild.
`flipclock` itself: one maintainer (`objectivehtml`), MIT, 4 releases in one day (2025-08-24), nothing since. Before that, nothing from 2019 to 2025.

## Other findings

- Ticks are `requestAnimationFrame` driven, one decrement per tick. A hidden tab pauses rAF, so the clock should lag by the hidden time. Not measured: headless browsers never hide. 0.7.7 used `setInterval`, which also throttles in background tabs. The board reloads the remaining time from the server on each draft change, which limits the lag either way.
- The `elapsedTime` face is wall-clock based but stops without drawing `00:00` (WebKit showed `00:01` at stop), and it needs a new face per start. The `counter` face draws zero reliably. The wrapper uses `counter`.
- The type definitions are complete, and the `Face` / `Theme` hooks are a real extension point.

## Recommendation

Use FlipClock 1.0.1 behind the wrapper, and treat the fork as a later option rather than a reason to delay phase 4.

Reasons:

1. Everything the ticket asks for works: zoneless, a strict CSP (with the static stylesheet), the same look, and ~11 kB brotli.
2. The wrapper is 90 lines and is the only thing the board sees. Replacing the library later changes one file.
3. A custom element is a project of its own (animation, theming, tests, a repository, releases) for a clock that works.

Risks to accept or fix in a fork:

- One maintainer, no release since the rewrite week.
- The dependencies are vendored, so security fixes need a rebuild by someone. This is the strongest argument for the fork you described: a fork that depends on `solid-js` and `goober` for real, or drops them, gives `npm audit` and Renovate something to see.
- The hook quirks and the label mutation above are the natural content for an upstream issue.

If the choice is the fork: it needs tickets for (1) fork and build with real dependencies, (2) fix the hook order and label handling, (3) a CSP-safe theme path (`nonce` option for `goober`), (4) publish to the repository's registry. Ticket 06 would be blocked by them.

## Fork experiment: externalize the dependencies

Done in a clone of `objectivehtml/flipclock` (master, 2025-08-23). Files to overlay on your clone: `.scratch/angular-rewrite/flipclock-fork/` (see its README).

What changed (4 files, about 90 lines, most of it the lockfile):

- `vite.config.ts`: the ES build marks `solid-js`, `goober` and `date-fns` external. The UMD build (`--mode umd`) stays self-contained for `<script>` use.
- `package.json`: `build` runs both builds. Minimums raised to `solid-js` 1.9.20, `goober` 2.2.0, `date-fns` 4.4.0 (the lockfile is regenerated).
- `.changeset/externalize-dependencies.md`: a patch release note.

Results:

| Check | Result |
| --- | --- |
| Upstream baseline (123 tests, build) | Passes; reproduces the published 67.9 kB `es.js` with no imports |
| Upstream tests after the change | 123 / 123 pass |
| `FlipClock.es.js` | 67.9 kB → 47.1 kB, now imports `solid-js`, `solid-js/web`, `date-fns`, `goober` |
| Angular 22 build of the prototype with the packed fork | Builds, no resolver problems |
| Zoneless run in Chromium, Firefox, WebKit | Passes, same as before |
| Production size of the prototype | +6.0 kB raw, +1.8 kB brotli over the vendored build (the dependencies are no longer tree-shaken as one unit) |
| `npm audit` / Renovate | Can now see all three packages |

Effort: about two hours including the checks, not the half day I estimated. The expected resolution risk with `solid-js/web` did not appear.

Unexpected benefit: `goober` 2.2.0 sets `style.nonce = window.__nonce__` when it creates its `<style>`. With the fork, a CSS-in-JS theme passes the strict policy once the app sets `window.__nonce__`. The nonced `_goober` placeholder is not needed. Verified in Chromium: zero violations, theme applied.
Side effect to know: with 2.2.0 the placeholder approach stops working, because goober overwrites its nonce with `undefined`.

## Published fork: `@mattheworres/flipclock@1.1.0-security.0`

Swapped in for 1.0.1 in the prototype with an npm alias (`"flipclock": "npm:@mattheworres/flipclock@1.1.0-security.0"`), so imports and the stylesheet path did not change. No app code changed.

| Check | Result |
| --- | --- |
| `ng build` | Passes. `npm install` reports 0 vulnerabilities |
| Start, countdown, "Time's up!", manual stop (Chromium, Firefox, WebKit) | Same as 1.0.1. No console errors |
| Minified size of the entry points the wrapper uses | 34,139 B: `solid-js` 15,203, `goober` 1,871, `flipclock` 17,042, app 22 |
| Strict CSP, default theme | No violations |
| Strict CSP, CSS-in-JS theme, nonced `_goober` placeholder | Blocked (1–2 violations), as predicted for `goober` 2.2.0 |
| Strict CSP, CSS-in-JS theme, `window.__nonce__` set from the `ngCspNonce` value | Zero violations, theme applied |

Conclusion: the published fork works as a drop-in replacement. A CSS-in-JS theme under a strict CSP needs `window.__nonce__`, not the placeholder. The default static stylesheet needs neither.

Not done: a side-by-side run against 1.0.1 numbers, and the project's E2E suite (the prototype is not part of it).
