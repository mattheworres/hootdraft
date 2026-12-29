# E2E suite

One Playwright suite for two clients: the AngularJS client in `app/` and the new Angular client. The suite belongs to neither client. See `AngularRewrite.md`, Section 2.3, and the rules in `.scratch/angular-rewrite/issues/02-e2e-stack-ci-and-suite-on-angularjs.md`.

## Start the stack

The suite runs against its own Docker Compose project, `hootdraft-e2e`. It has its own database volume, so the developer database is never touched. The two stacks can run at the same time.

| What | Where |
| --- | --- |
| Client and API | `http://localhost:8100` |
| New client (`client/`) and API | `http://localhost:8101` |
| Email inbox (Mailpit) | `http://localhost:8125` |
| MariaDB | `127.0.0.1:3407`, database `hootdraft_e2e`. The passwords are in `stack/e2e.env` |

1. Build the AngularJS client at the repo root, as for the developer box: `yarn install`, then `npx gulp build`. The stack serves the same build. Build before you start the stack for the first time.
   Build the new client in `client/` too: `npm ci`, then `npm run build`. The stack serves `client/dist/browser/`.
2. Install the PHP packages, if the developer box did not: `docker compose exec php composer install`.
3. In `e2e/`, install the packages and the browsers:

   ```sh
   npm install
   npx playwright install chromium firefox webkit msedge
   ```

4. Start the stack:

   ```sh
   npm run stack:up        # start
   npm run stack:down      # stop
   npm run stack:destroy   # stop and delete the E2E database volume
   ```

The stack differs from the developer box in these ways:

- **reCAPTCHA.** The API and the client use Google's public test keys, so each check passes.
- **Client settings.** nginx answers `/js/dev.js` with `stack/nginx/client-config.js`, not with the generated file. One client build works for both stacks.
- **API mode.** The API runs as in production (`APP_ENV=prod`, no debug), with its own `var/` directory.
- **Draft cache.** `CACHE_SECONDS` is `1`. See the timestamp helper.

After you change a template in `app/`, build the client again at the repo root (`npx gulp buildJs` is enough). The stack serves the new build at once.

## Run the suite

Before you mark the work done, run what `node bin/check-e2e-fresh` asks for. It picks the runs from the changed files:

| Changed files | New client | AngularJS |
| --- | --- | --- |
| Only `client/`, `e2e/screenshots/`, or `docs/flow-inventory.md` | All migrated rows | None |
| A spec file in `e2e/tests/`, except the specs of the `helpers` project | All migrated rows | That spec file |
| Anything else, except notes, documents, the root `tests/` (PHPUnit), and agent and CI settings | All migrated rows | The whole suite |

The whole suite is `--project=chromium --project=helpers`, with no file or `-g` filter. A change in `client/` also needs a new build of the new client. CI runs everything on both clients, and Firefox, WebKit, and Edge on a pull request. Run another browser locally only to fix a failure that CI shows.

```sh
npm test                               # all four browsers and the checks of the helpers (CI runs this)
npm run test-ui                        # open Playwright's UI mode
npx playwright test --project=chromium # one browser: chromium, firefox, webkit, or edge
npx playwright test --project=chromium --project=helpers # whole suite
npx playwright test 5a-login           # one file
npx playwright test -g LOGIN-02        # one inventory row
npx playwright show-report             # the report of the last run
# A whole-suite run writes test-results/results.json: results per test and browser. bin/check-e2e-fresh reads it.
# Any other local run (a file, -g, another --project, --repeat-each) writes test-results-filtered/ and leaves it alone.
# The check reads that folder for a run of spec files.
npm run typecheck
npm run format
```

Before each run, the global setup (`global-setup.ts`) does the following:

1. Drops the E2E database and runs the migrations.
2. Deletes each email in Mailpit.
3. Creates the first Admin (`FIRST_ADMIN` in `helpers/stack.ts`).
4. Loads the Pro Player list of each League from `resources/`.

Tests run at the same time on one database. Each test creates its own users and Drafts with names that no other test uses. Do not write a test that depends on the database being empty.

An upload replaces the whole Pro Player list of a League. Only the tests of route group 8B upload, and only to `NFLE`, with the small CSV files in `fixtures/`. A test that searches for a Pro Player uses another League.

## Select the client

The `E2E_CLIENT` environment variable selects the client under test:

| Value | Client | Base URL |
| --- | --- | --- |
| `angularjs` (default) | `app/` | `http://localhost:8100` |
| `angular` | `client/` | `http://localhost:8101` |

```sh
E2E_CLIENT=angular npm test
```

On the new client, the suite runs only the rows with a value in the "Migrated" column of `docs/flow-inventory.md` (`helpers/migrated-rows.ts`). Before the first migrated row, it runs no test: add `--pass-with-no-tests`. To run a row before you mark it, turn the list off with `E2E_ALL_ROWS=1`, then filter as usual:

```sh
E2E_CLIENT=angular E2E_ALL_ROWS=1 npx playwright test --project=chromium -g LOGIN-02
```

The run on the new client keeps its results in `test-results-angular/` and its report in `playwright-report-angular/`, so it does not replace the results of the run on AngularJS. A filtered run on the new client writes `test-results-filtered-angular/`. A run of all migrated rows includes `--project=chromium`, or no `--project`, and no other argument.

After you change the new client, build it again in `client/` (`npm run build`). The stack serves the new build at once.

## Helpers

Import `test` and `expect` from `helpers/test.ts`, not from `@playwright/test`. This `test` adds the `setup` fixture and the `newViewerPage` fixture. `await newViewerPage()` opens a second viewer: a page in a new browser context with its own cookies and clock. The test closes the context when it ends.

### API setup: `setup` fixture (`helpers/api.ts`)

Each test creates its state through the API. Only the flow under test goes through the UI. The setup uses the API at the address of the client under test, because the API keeps its Draft cache by host and port.

```ts
import { expect, test } from '../helpers/test';

test('DRAFT-01 ...', async ({ page, context, setup }) => {
  const commissioner = await setup.registerCommissioner();
  const draft = await setup.createDraft(commissioner, { status: 'In Progress', managers: ['Ann', 'Bob'] });
  const pick = await setup.addPick(commissioner, draft, { firstName: 'Davante', lastName: 'Adams' });

  await setup.logInBrowser(context, commissioner); // skip the login screen
  await page.goto(`/draft/${draft.id}`);
});
```

| Method | Result |
| --- | --- |
| `registerCommissioner(overrides?)` | A new Enabled, Email Verified user with a login session. Pass `name`, `email`, or `password` to set them |
| `registerAdmin(overrides?)` | The same, with the Admin role |
| `registerEmailUnverifiedUser(overrides?)` | A new Email Unverified user. Returns the credentials only. The registration email is in Mailpit |
| `logIn(credentials)` | A new login session for an existing user |
| `setUserEnabled(admin, user, enabled)` | Enables or disables a user. A Disabled user cannot log in, and their login session ends |
| `createDraft(commissioner, options?)` | A Draft. `status` is `'Setting Up'` (default), `'In Progress'`, or `'Complete'`. Other options: `name`, `league`, `style`, `rounds`, `password` (the Draft Password), `managers`, `depthChartPositions` |
| `setDraftStatus(commissioner, draft, status)` | Moves a Draft to Setting Up or In Progress |
| `draftStatus(commissioner, draft)` | The status of a Draft now: `'Setting Up'`, `'In Progress'`, or `'Complete'` |
| `addManagers(commissioner, draft, names)` | Adds Managers. Returns each Manager in Draft Order |
| `setRoundTimes(commissioner, draft, roundTimes)` | Replaces the Round Times. `[{ seconds: 60 }]` is one time for each round. `[{ round: 1, seconds: 60 }, ...]` is a time for each round |
| `addPick(commissioner, draft, entry?)` | Enters the current Pick. Returns its ID, round, number, and Manager |
| `addPicks(commissioner, draft, count)` | Enters the next `count` Picks. Returns the Selected Picks in Pick order |
| `currentPick(commissioner, draft)` | The Pick that is on the clock: its ID, round, number, and Manager |
| `lastSelectedPickIds(commissioner, draft)` | The IDs of the last five Selected Picks, the newest first |
| `editPick(commissioner, draft, pick)` | Saves the name, team, and position of a Selected Pick. Pass a copy of the Pick that `addPick` returned, with the new values |
| `addTrade(commissioner, draft, trade)` | Enters a Trade: `manager1Id`, `manager2Id`, `pickIds` |
| `tradeIds(commissioner, draft)` | The IDs of the Trades of a Draft |
| `assignPickToPosition(user, draft, pick, position)` | Puts a Selected Pick in the Depth Chart position of its Manager with that name |
| `uploadProPlayers(admin, league, csvPath)` | Replaces the Pro Player list of one League |
| `requestPasswordReset(user)` | Starts the lost password process. The lost password email with the Reset Key is in Mailpit |
| `resetPassword(user, resetKey, password)` | Sets the password with a Reset Key, which uses the key up |
| `inviteUser(inviter, overrides?)` | Invites a new user. The invite email with the Reset Key is in Mailpit. Returns `name` and `email` |
| `logInBrowser(context, user)` | Gives a browser context the login session of the user |
| `logInNewCommissioner(context, overrides?)` | `registerCommissioner`, then `logInBrowser`. Returns the user |
| `logInNewAdmin(context, overrides?)` | `registerAdmin`, then `logInBrowser`. Returns the user |

A user that a helper returns has `name`, `email`, `password`, and `api`. Use `user.api` to send any other API request as that user, for example `await commissioner.api.get('commish/profile')`.

A Complete Draft gets a Pick for each Manager in each round, because a Draft becomes Complete only with its last Pick.

### Clock: `helpers/clock.ts`

Install the Playwright clock with `installClock(page)`, never with `page.clock.install()`, and call it before `page.goto`. Playwright 1.65.1 can run two zero-delay timers in the wrong order, which left a loading overlay on screen. The helper raises each `setTimeout` delay below 1 ms to 1 ms, so a paused clock must move to run such a timer. Remove the correction when Playwright keeps the order that the timers were set.

`pauseClock(page)` stops the clock, which until then runs in real time. Move it with `page.clock.runFor`.

### Mailpit: `helpers/mailpit.ts`

```ts
const { key, link } = await readEmailVerificationKey(email); // the newest email with a /verify link
const { key, link } = await readResetKey(email);             // the newest lost password email or invite email
```

Each function waits up to ten seconds for the email. `link` is the emailed link, so a test can open it with `page.goto(link)`.

`linkPath(link)` is the path of the link. Open that path, not the link: the host in the email can differ from the client under test. `withWrongKey(path)` replaces the key at the end of a path with a key that matches no user.

### Forms: `helpers/form.ts`

`cancelButton(page)` finds the **Cancel** button. `workingModal(page)` finds the "Working . . ." dialog that blocks the screen while a save runs. `emailField(page)` finds the Email field. `expectEmailValidationMessages(page)` checks the messages of the Email field. `expectPasswordValidationMessages(page, field)` and `expectConfirmValidationMessages(page, field)` check the messages of a Password and a Confirm field. Fill the Password field before the Confirm check.

### Navigation: `helpers/navigation.ts`

`userLink(page, name)` finds the link in the navigation that shows the logged-in user's name. `profileHeading(page)` finds the heading of the profile screen. `homeHeading(page)` finds the heading of the home screen. `logoLink(page)` finds the logo link, which opens /home. `inviteFriendLink(page)` finds the **Invite A Friend** link. `expectFooterHidden(page)` checks that the footer is hidden. Call it once the screen has loaded. `expectLoginRoute(page)` checks that the client went to the login screen. `adminMenuButton(page)` finds the **Admin Stuff** menu button, which only an Admin sees.

`expectMenuLinksOpenRoutes(page, { linkByName, reopen }, routes)` selects each link of an open menu and checks its route. `routes` is a list of `{ link, url }`. `reopen` opens the menu again after each link.

### reCAPTCHA: `helpers/recaptcha.ts`

`recaptchaCheckbox(page)` finds the box by its iframe title. `completeRecaptcha(page)` clicks it and waits until it is checked. The E2E stack uses Google's public test keys, so no challenge shows.

### Server time: `helpers/timestamps.ts`

The Playwright clock (`page.clock`) controls client timers. For server time, move a stored timestamp into the past:

```ts
await setDraftStartTime(draft.id, { minutes: 4 });      // the Pick Timer of the first Pick counts from here
await setDraftStatsGeneratedTime(draft.id, { hours: 72 }); // the date of the Draft Stats on the Admin Draft Stats screen
await forgetDraftStats(draft.id);                       // a Complete Draft with "Never" generated: no Draft Stats
await setPickDuration(pick.id, 60);                     // the Draft Stats generated after this use the duration
await setPickTime(pick.id, { seconds: 50 });            // the Pick Timer of the next Pick counts from here
await setDraftCreateTime(draft.id, { hours: 48 });     // the Draft list orders by this time
await setDraftEndTime(draft.id, { minutes: 11 });       // past the ten-minute rule for a Complete Draft
await setEmailVerificationKeyTime(email, { hours: 49 }); // the key expires after 48 hours
await setResetKeyTime(email, { hours: 2 });             // the key expires after one hour
```

- This file is the only code that writes test state to the E2E database. If a test needs a different timestamp, add a function here.
- The age is measured on the database clock, not on the clock of your machine.
- The API caches each Draft row. `setDraftStartTime`, `setDraftEndTime`, and `forgetDraftStats` wait two seconds, so that the cached row expires.
- `forgetDraftStats` and `setPickDuration` write more than a timestamp. No API call gives a Complete Draft without Draft Stats, or a Pick of an exact duration.

### Client under test: `helpers/client.ts`

`footerVersionText` is the text of the footer link to the project, which differs by client: "HootDraft v2.4.0" on AngularJS and "HootDraft v3.0.0" on the new client. `CLIENTS` holds the base URL of each client. The [screenshot report](#screenshot-report) reads it to find both sides.

#### Known failure on AngularJS

For a row with a "Known defect" value, assert the correct result and mark the test:

```ts
test('NAV-10 ...', async ({ page }) => {
  knownFailureOnAngularJs('W-05');
  // assert the correct result
});
```

The test still runs. On the AngularJS client it must fail: if it passes, the run fails, so remove the mark. On the new client the mark does nothing, and the test must pass.

### API errors: `helpers/intercept.ts`

For the "API error" rows, make one API route fail before the step that sends the request:

```ts
await failApiRequest(page, { method: 'GET', path: 'drafts' });                 // 500
await failApiRequest(page, { path: /^draft\/\d+\/picks$/, status: 404, body: { success: false } });
```

`path` is the path after `/api/`. The request never reaches the API.

For the rows that say "no request is sent", record the matching API requests before the step and check the list after it:

```ts
const loginRequests = recordApiRequests(page, { path: 'login' });
// the step
expect(loginRequests).toEqual([]);
```

`recordApiRequests` sees a request when it is sent. When the step needs the answer to have arrived, wait for it:

```ts
const failedPoll = waitForApiResponse(page, { path: `draft/${draft.id}` });
// the step
await failedPoll;
```

To answer a request with a body of your own, when the API cannot give it on demand (for example the exact durations of Draft Stats), use `fulfillApiRequest`. The status is 200 unless you pass another. The request never reaches the API:

```ts
await fulfillApiRequest(page, { method: 'GET', path: `draft/${draft.id}/stats` }, body);
```

To change some fields of the real answer, for example to a fixed time, use `amendApiResponse`. The request reaches the API.

To keep a loading indicator on screen, hold the answer to a request until the step is done. The request still reaches the API:

```ts
const release = await holdApiResponses(page, { path: 'register' });
// the step, then the checks of the loading indicator
release();
```

For a file upload, use `holdApiRequests` instead. It holds the request itself, because `route.fetch()` drops the multipart file. The request reaches the API only after `release()`.

`expectLoadingUntilReleased(scope, release, { text?, whileLoading? })` is that step for the rows of a slow request. It checks that the indicator shows in `scope` (a page or a panel), runs the optional `whileLoading` checks, calls `release`, and checks that the indicator goes. `text` is the text of the indicator, "Loading..." by default:

```ts
const release = await holdApiResponses(page, { method: 'GET', path: 'drafts' });
await page.goto('/home');
await expectLoadingUntilReleased(page, release);
```

### Tables: `helpers/table.ts`

`leagueSearch(page)` finds the "Search Leagues..." box of a Draft table. `draftRows(page)` finds the Draft rows of the table on the home screen. `sortHeader(page, name)` finds a sort header by its name. `columnOnPage(rows, column)` reads the visible text of one cell in each row, in table order.

### Draft screen: `helpers/draft-screen.ts`

`draftName(page, draft)` finds the first place that shows the name of a Draft. `toolboxButton(page)` finds the **Commissioner Toolbox** button and `toolboxMenu(page)` its menu. `draftPasswordHeading(page)` finds the heading of the Draft Password dialog. `LOAD_WARNING` is the warning toast of a Draft that fails to load, or whose poll fails. `openDraftScreen(page, draft)` opens the Draft screen, waits until the Draft has loaded, and returns the route. `openDraftScreenWithClock(page, draft)` installs the Playwright clock first. `openRoute(page, route, loaded)` opens any route and waits until the `loaded` locator is visible, and `openWithClock` installs the clock first. `visiblePanel(scope, testId)` finds the visible panel with that test ID: the Draft index keeps the panels of other views in the page. `commishActions(page)` is the visible Commish Actions panel of the Draft index. `pickRows(scope)` finds the visible Pick rows in a panel or a dialog. `openDraftScreenLoggedIn(page, context, setup)` does the same as `openDraftScreen` for a new, logged-in Commissioner with an In Progress Draft, and returns the Commissioner, the Draft, and the route. It is the starting state of the rows where a logged-in viewer opens an auth route. `DRAFT_POLL_MS` is the interval at which the client polls an In Progress Draft. Move the Playwright clock by it to run the next poll.  `expectDraftStatusRedirect(page, setup, { route, status, message, loggedInContext? })` covers the "redirects for a Draft status" rows: the viewer opens a Draft screen, then the route of a Draft in `status`, and the test checks the warning toast and the return to the first screen. The viewer is anonymous, or with `loggedInContext` the Commissioner of the Drafts, logged in to that context, for a Commissioner route. `expectRedirectToPreviousRoute(page, message, previousRoute)` is its second half, for a test that sets up the first screen itself. `SETTING_UP_TOAST` is the warning toast for a Setting Up Draft. A `DraftRoute` builds the route of one Draft screen from the Draft. `draftIndexRoute` and `tradesRoute` are the routes of the Draft index and the Trades screen. `tradeCards(page)` finds the visible Trade cards of the Trades screen, and `tradeAssets(trade)` the Trade Assets of a card. `managersApiPath(draft)` is the API path of the Managers of a Draft. `expectNoDraftPolls(page, draft, intervals?)` runs the clock over three intervals, or `intervals`, and checks that no request for the Draft is sent. Install the clock first. `expectInProgressCommishView(page)` checks the Draft index of INDEX-09: the Commish Actions and League Details of an In Progress Draft for its Commissioner.

### Draft Board: `helpers/draft-board.ts`

`boardRoute` is the `DraftRoute` of the Draft Board. `boardPicks(page)` finds the Pick cells of the Draft Board, in Board order. `pickTimer(page)` is the flip clock of the Pick Timer, and `pickTimerDisabled(page)` is the text that shows in its place when the Draft has no Round Times. `flipClockSeconds(page)` reads the seconds that the flip clock shows. `expectFlipClockBetween(page, min, max)` waits until the flip clock shows a value in that range. The API measures the Pick Timer on the database clock, so a test can expect a range only, not one exact value.

### Visible text: `helpers/text.ts`

`VISIBLE_TEXT` is the option for `toHaveText` and `toContainText` that skips hidden text, such as error panels and phone-width variants of a view. `fullName(pick)` is the name of a Pick's player as the screens show it.

### Toasts: `helpers/toast.ts`

```ts
await expectToast(page, { title: 'Logged In', message: 'Welcome back, Ann!' });
```

The AngularJS toast has no role and no `data-testid`, so this helper asserts the visible text. `expectAlreadyLoggedInToast(page, user)` asserts the toast that a logged-in viewer gets on an auth route. `SERVER_ERROR_TOAST` is the message of the toast for an API answer with status 500. `EXPIRED_SESSION_TOAST` is the message of the shared toast for a session that ended on the server. `expectExpiredSessionLogout(page)` checks the result of a save after the session ended: the login screen and only that toast.

`expectToast` passes when the first toast shows, so it cannot see a duplicate that arrives a moment later. `expectSingleToast(page, message)` waits for the network to go quiet, then asserts exactly one toast with that message.

### Network idle: `helpers/network.ts`

`waitForNetworkIdleBounded(page)` waits for the network to go idle, but gives up after 5 seconds and lets the caller go on. With a completed reCAPTCHA box on the page, Chromium sometimes never reports an idle network, though no request is pending. The cause is unknown, so the wait is bounded. The screenshot report and the specs that need a quiet page use it.

## Screenshot report

A review aid that compares the appearance of the two clients. It is not a gate. For each screen, it captures the old client and the new client in Chromium at one desktop viewport (1280 x 720), as a full page. The report is a static page, `screenshot-report/index.html`. For each screen, it shows the old capture, the new capture, an overlay with the changed pixels in magenta, and the percentage of changed pixels. The largest difference is first. A screen that the tool cannot capture is above them, with its error.

### Run it

Start the stack, then run the tool in `e2e/`. Like the suite, each run resets the E2E database.

```sh
npm run screenshots                # each screen
npm run screenshots -- -g Login    # the screens whose name matches
```

| Variable | Side | Default |
| --- | --- | --- |
| `SCREENSHOT_OLD_URL` | Old client | `http://localhost:8100` |
| `SCREENSHOT_NEW_URL` | New client | `http://localhost:8101` |

Build the new client before you run the tool (see [Start the stack](#start-the-stack)). To check a new entry, put the AngularJS client on both sides. Each screen then shows 0%:

```sh
SCREENSHOT_NEW_URL=http://localhost:8100 npm run screenshots
```

### When you migrate a route group

Each pull request that moves screens to the new client does these steps:

1. Add each screen of the route group to `SCREENS` (see [Add a screen](#add-a-screen)). Add one entry for each viewer and Draft status that changes the appearance. The rows of `docs/flow-inventory.md` list them. Keep the entries of earlier pull requests.
2. Run the tool with the AngularJS client on both sides. Each new entry must show 0%.
3. Run the tool against the new client. Fix each difference that you did not intend. The footer version text differs on each screen that shows the footer.
4. Before the commit, give the human reviewer a commit message that also serves as the pull request description. Follow "Commit message and pull request description" in `docs/writing-style.md`. In the hand-off message, state each difference that remains in the report, with the reason. If none remains, say so.

The tool captures a route as it loads. If a screen shows only after a click, such as a dialog, give its `ScreenState` a `step`. The tool runs it before the screenshot.

### Add a screen

Add an entry to `SCREENS` in `screenshots/screens.ts`:

```ts
{
  name: 'Trades',
  setup: async (api) => {
    const draft = await api.createDraft(await api.registerCommissioner(), { status: 'In Progress' });

    return { route: tradesRoute(draft), loaded: (page) => draftName(page, draft) };
  },
},
```

`name` is the heading in the report, and no two screens share one. `setup` creates the state of the screen with the [API setup helpers](#api-setup-setup-fixture-helpersapits). It runs once for both clients, so they show the same data. It returns:

| Field | Value |
| --- | --- |
| `route` | The route of the screen |
| `user` | The logged-in viewer, from `registerCommissioner` or `registerAdmin`. Leave it out for an anonymous viewer |
| `loaded` | A locator that is visible when the screen has its data. Use role, label, or `data-testid`, which both clients share |
| `step` | Optional. Runs after `loaded`, for a screen that shows only after a click |
| `mask` | Optional locators of areas that differ between two captures of one client, such as a running Pick Timer. The report paints them gray |
| `timeoutMs` | Optional. Replaces the 30 second test timeout, for a `step` that takes real time, such as five failed polls |

For a Draft screen with no other state, `draftScreen(name, route, status)` in the same file does the same in one line. For the Draft index, `draftIndexScreen(name, status, options)` also waits for the data of the Draft status, and takes the viewer, the Managers and the Selected Picks.

After you add a screen, run it with the AngularJS client on both sides. If it does not show 0%, add a `mask`.

## CI

`.github/workflows/ci.yml` runs `composer check` in the developer box, then this suite. A push runs Chromium. A pull request runs Chromium, Firefox, WebKit, and Edge. Each browser runs in two shards (`--shard=1/2` and `--shard=2/2`), each in its own job. A failed shard keeps its report as an artifact.

On a pull request, the first Chromium shard also makes the [screenshot report](#screenshot-report). It uploads the report as the `screenshot-report` zip file and links it from the run summary and from a pull request comment, which each push updates. A failed capture does not fail the job.

One job builds the AngularJS client. Another job runs `ng lint`, `ng test`, and `ng build` for the new client in `client/`. Each shard downloads both builds. After the suite on AngularJS, each shard runs the migrated rows on the new client in the same browser (see [Select the client](#select-the-client)). `vendor/` is cached by the hash of `composer.lock`, and the yarn and npm downloads are cached by their lock files. The layers of the PHP image are cached by the hash of its Dockerfile. `composer check` writes that cache, and the shards read it. Each shard starts the E2E stack in the background while its browser installs.

While a shard runs, its check "E2E progress (browser, shard/2)" shows the tests done, the total of that shard, and the failures, for example "120/183 · 2 failed". `reporters/github-progress.ts` adds this check and updates it every 15 seconds. It needs the job permission `checks: write`. Without the `E2E_PROGRESS_CHECK` and `E2E_PROGRESS_SHA` variables, for example on a local run, it does nothing. A pull request from a fork gets a read-only token, so its runs show no progress check.

## Known limits

- **The first Admin.** The API has no route that makes the first Admin. The global setup gives the role with one SQL statement, as part of the database reset.
- **The Docker clock.** After a laptop sleeps, the clock of the Docker VM can be behind. The timestamp helper is safe. Restart Docker if a run is slow or times out.
