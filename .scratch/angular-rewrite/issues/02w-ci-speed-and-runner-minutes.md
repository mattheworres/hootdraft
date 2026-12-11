# 02w: CI speed and runner minutes

**What to build:** Changes to `.github/workflows/ci.yml` that make a CI run shorter and use fewer runner minutes. The repository is public, so GitHub-hosted runners cost nothing, but the project uses them with care.

**Blocked by:** 02a

**Status:** in-progress

## Where the time goes

Measured on run 45857262402 (02j pull request, four browsers, all passed). Read a run with `gh run view <id> --json jobs`.

- A pull request run takes about 11 minutes: `composer check` (163s), then the slowest browser job (Firefox, 492s). It uses about 32 runner minutes.
- Each browser job: build the client 13–20s, install the browser 15–49s, start the E2E stack 67–85s, run the suite 259–359s.
- Inside "Start the E2E stack": the PHP image build takes about 54s. Its `apt-get` and PHP-extension step takes 44s of that. The database takes about 11s to become healthy. `composer install` takes about 3s.
- `composer check` spends 82s on "Start the developer box", which builds the same PHP image.

The 02L pull request added three changes: one client build for all browser jobs, a `vendor/` cache, and the yarn and npm caches. They save about 25s per browser job. Take the "after" numbers from the second run of that branch, because the first run fills the caches.

## Work

- [x] Record the timings of the second run after the 02L pull request, in the same form as above
- [x] Cache the layers of the PHP image in the GitHub Actions cache, in `composer check` and in each browser job. The two Compose files pass a different `APP_UID`, so only the layers before the `usermod` step are shared. Check that the `apt-get` and PHP-extension layer comes from the cache on a second run
- [x] Start the E2E stack in the background while the browser installs, and wait for it before the suite runs. The two steps do not depend on each other
- [x] Ask the maintainer whether to shard the slowest browser jobs. A shard adds its own setup time, about 2 minutes today, but no test runs twice. Do it only if the maintainer agrees. The maintainer agreed on 2026-12-11: two shards for each of the four browsers
- [ ] Record the new timings and runner minutes of a pull request run here, next to the baseline

## Baseline after 02L

Run 48614350340 (02V pull request, caches from 02L warm, 339 tests).

- `composer check`: 148s. "Start the developer box" 73s, `composer check` 68s.
- Edge: install the browser 32s, start the E2E stack 68s, suite 653s.
- WebKit: install the browser 27s, start the E2E stack 63s, suite 643s.
- Chromium: suite 677s.
- Firefox: install the browser 167s, suite 729s.

The suite has doubled since run 45857262402, so the suite is now most of each job.

## Layer cache and background stack

Run 48719225812 (02W pull request). Each Compose file has a fixed `image:` name, so CI builds the image with the cache and starts without `--build`. The cache is keyed by the Dockerfile, and only `composer check` writes it.

- Attempt 1 (cache empty): `composer check` 175s. It built the image in 65s and saved the cache. The browser jobs read that cache: the `apt-get` and PHP-extension layer said `CACHED`, and "Wait for the E2E stack" took 1–20s, where starting the stack took 63–85s before.
- Attempt 2 (cache warm): `composer check` 118s. Building the image took 9s and starting the box 15s, where "Start the developer box" took 73s before.
- Suites in attempt 1: WebKit 805s, Firefox 710s, Edge 652s, Chromium 597s. The jobs took 688–865s.
- Attempt 2 failed in "Install the browser" for Chromium: `packages.microsoft.com` answered 403 to `apt-get update`. The install step now tries three times.
- Suites in attempt 2: Firefox 795s, WebKit 726s, Edge 652s. Installing the browser took 24–57s, and "Wait for the E2E stack" took 0–13s. The jobs took 717–862s.
- Attempt 3 ran Chromium again and passed: suite 624s, screenshot report 18s, job 722s.

## Shards

Each of the four browsers runs in two shards (`--shard=N/2`, a `shard` axis in the matrix). The config has `fullyParallel: true`, so Playwright splits by test: the Chromium shards hold 183 and 182 tests. The helper checks are split across the Chromium shards like the other tests. Today all 26 fall in shard 1. The screenshot report runs in Chromium shard 1 only. Each shard has its own progress check, "E2E progress (browser, N/2)", and its own failure report.

Run 48726092032 (02W pull request, first run with shards, cache warm): 10m45s, against about 16.5 minutes for run 48719225812. The eight shard jobs took 354–509s. With `composer check` (129s) and the client build (26s), the run used about 60 runner minutes, against about 54.

That run failed PROFILE-02 in WebKit shard 1. ngAnimate shows the profile form a frame after its values arrive, and WebKit applied the autofocus of the Email field at a later frame, in the middle of the fill of the password. `5d-profile.spec.ts` now waits two frames after the form shows, before it fills a field.

The job names change from `E2E (chromium)` to `E2E (chromium, 1)`. The ruleset on `develop` requires no status checks, so no setting needs the old names.

## Not in scope

- Caching the Playwright browsers: most of the install time goes to system packages, which the cache does not hold, and Edge installs as a system package.
- Skipping CI for docs-only changes: a required check that never runs blocks the merge.
