import { BrowserContext, Page } from '@playwright/test';
import path from 'node:path';
import { ApiSetup, League } from '../helpers/api';
import { knownFailureOnAngularJs } from '../helpers/client';
import {
  expectLoadingUntilReleased,
  failApiRequest,
  holdApiRequests,
  recordApiRequests,
  waitForApiResponse,
} from '../helpers/intercept';
import { adminMenuButton, expectLoginRoute } from '../helpers/navigation';
import { expect, test } from '../helpers/test';
import { expectToast } from '../helpers/toast';

// Route group 8B of docs/flow-inventory.md. Each test name starts with the row ID.

// An upload replaces the whole Pro Player list of its League. No other test searches the NFLE Pro Players, so the
// lists that the global setup loads stay usable for them.
const UPLOAD_LEAGUE: League = 'NFLE';
const UPLOAD_LEAGUE_LABEL = 'Football - Extended Rosters (NFL)';

const FIXTURES = path.join(__dirname, '..', 'fixtures');
const VALID_FILE = path.join(FIXTURES, 'pro-players-valid.csv');
const REFUSED_FILE = path.join(FIXTURES, 'pro-players-refused.csv');
const FIXTURE_PRO_PLAYER = 'Tom Talonworth';
// In the NFLE list of the global setup. It shares the first name of FIXTURE_PRO_PLAYER, so one search shows both.
const REPLACED_PRO_PLAYER = 'Tom Brady';

const ROUTE = '/admin/proplayers';
const UPLOAD_API_PATH = 'admin/proplayers';
const LEAGUES_API_PATH = 'admin/leagues';
const MISSING_SELECTION_TOAST = 'You must select a league AND a CSV file first!';
const LEAGUES_ERROR_TOAST =
  'Unable to load league data, check dev tools and report findings to the open source project (please!)';
const NO_LEAGUE = 'Pick a league, any league';

const heading = (page: Page) => page.getByRole('heading', { name: 'Manage Autocomplete Data' });
const leagueMenu = (page: Page) => page.getByTestId('league-menu');
const leagueOption = (page: Page, label: string) => page.getByRole('link', { name: label, exact: true });
const fileInput = (page: Page) => page.getByTestId('pro-player-file');
const uploadButton = (page: Page) => page.getByRole('button', { name: 'Upload Player Data' });
const leagueMissing = (page: Page) => page.getByText('League is missing', { exact: true });
const searchBox = (page: Page) => page.getByRole('textbox', { name: 'Search Players' });
const suggestions = (page: Page) => page.getByTestId('pro-player-suggestion');

async function openProPlayersAsAdmin(page: Page, context: BrowserContext, setup: ApiSetup) {
  const admin = await setup.logInNewAdmin(context);
  const leagues = waitForApiResponse(page, { path: LEAGUES_API_PATH });
  await page.goto(ROUTE);
  await leagues;

  return admin;
}

async function chooseLeague(page: Page) {
  await leagueMenu(page).click();
  await leagueOption(page, UPLOAD_LEAGUE_LABEL).click();
  await expect(leagueMenu(page)).toHaveText(UPLOAD_LEAGUE_LABEL);
}

/** A file above the 768 KB limit of the file input. Built here, so the repository holds no large fixture. */
function largeFile() {
  const row = 'Hootington, Ollie;QB;OWL\n';

  return {
    name: 'pro-players-large.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`Player;Position;Team\n${row.repeat(Math.ceil((800 * 1024) / row.length))}`),
  };
}

test('PRO-01 the form has the League menu, the file input, and the Upload button', async ({ page, context, setup }) => {
  await setup.logInNewAdmin(context);
  await page.goto('/home');
  await adminMenuButton(page).click();
  await page.getByRole('link', { name: 'Player Data' }).click();

  await expect(page).toHaveURL(ROUTE);
  await expect(heading(page)).toBeVisible();
  await expect(leagueMenu(page)).toHaveText(NO_LEAGUE);
  await leagueMenu(page).click();
  for (const label of [
    'Football (NFL)',
    UPLOAD_LEAGUE_LABEL,
    'Baseball (MLB)',
    'Basketball (NBA)',
    'Hockey (NHL)',
    'Rugby (Super 15)',
  ]) {
    await expect(leagueOption(page, label)).toBeVisible();
  }
  await expect(fileInput(page)).toHaveAttribute('accept', '.csv');
  await expect(uploadButton(page)).toBeVisible();
});

test('PRO-02 a valid CSV file replaces the Pro Players of the League', async ({ page, context, setup }) => {
  const admin = await openProPlayersAsAdmin(page, context, setup);

  await chooseLeague(page);
  await fileInput(page).setInputFiles(VALID_FILE);
  const releaseUpload = await holdApiRequests(page, { method: 'POST', path: UPLOAD_API_PATH });
  await uploadButton(page).click();

  await expectLoadingUntilReleased(page, releaseUpload, {
    text: 'Uploading. . .',
    whileLoading: async () => {
      await expect(page.getByRole('progressbar')).toBeVisible();
      await expect(uploadButton(page)).toBeHidden();
    },
  });
  await expectToast(page, { message: `${UPLOAD_LEAGUE} player data updated!` });
  await expect(leagueMenu(page)).toHaveText(NO_LEAGUE);

  const draft = await setup.createDraft(admin, { status: 'In Progress', league: UPLOAD_LEAGUE });
  await page.goto(`/commish/draft/${draft.id}/picks/add`);
  await searchBox(page).fill('Tom');
  await expect(suggestions(page).filter({ hasText: FIXTURE_PRO_PLAYER })).toBeVisible();
  await expect(suggestions(page).filter({ hasText: REPLACED_PRO_PLAYER })).toBeHidden();
});

test('PRO-03 an upload with no League shows a warning toast and sends no request', async ({ page, context, setup }) => {
  await openProPlayersAsAdmin(page, context, setup);
  const requests = recordApiRequests(page, { path: UPLOAD_API_PATH });

  await uploadButton(page).click();

  await expectToast(page, { message: MISSING_SELECTION_TOAST });
  expect(requests).toEqual([]);
});

test('PRO-03 an upload with a League but no file shows a warning toast and sends no request', async ({
  page,
  context,
  setup,
}) => {
  await openProPlayersAsAdmin(page, context, setup);
  const requests = recordApiRequests(page, { path: UPLOAD_API_PATH });

  await chooseLeague(page);
  await uploadButton(page).click();

  await expectToast(page, { message: MISSING_SELECTION_TOAST });
  expect(requests).toEqual([]);
});

test('PRO-03 "League is missing" shows after an upload with no League and goes when a League is chosen', async ({
  page,
  context,
  setup,
}) => {
  knownFailureOnAngularJs('W-17');
  await openProPlayersAsAdmin(page, context, setup);

  await uploadButton(page).click();
  await expect(leagueMissing(page)).toBeVisible();

  await chooseLeague(page);
  await expect(leagueMissing(page)).toBeHidden();
});

test('PRO-04 a CSV file larger than 768 KB is not sent', async ({ page, context, setup }) => {
  await openProPlayersAsAdmin(page, context, setup);
  const requests = recordApiRequests(page, { path: UPLOAD_API_PATH });

  await chooseLeague(page);
  await fileInput(page).setInputFiles(largeFile());
  await uploadButton(page).click();

  await expectToast(page, { message: MISSING_SELECTION_TOAST });
  await expect(page.getByText('File too large', { exact: true })).toBeVisible();
  expect(requests).toEqual([]);
});

test('PRO-05 a CSV file that the API refuses gives a toast with the API messages', async ({ page, context, setup }) => {
  await openProPlayersAsAdmin(page, context, setup);

  await chooseLeague(page);
  await fileInput(page).setInputFiles(REFUSED_FILE);
  await uploadButton(page).click();

  await expectToast(page, {
    message:
      'Unable to upload player data: Rows 2 have a blank name or a comma with nothing on one side, so the existing players were kept.',
  });
  await expect(uploadButton(page)).toBeVisible();
});

test('PRO-06 an API error on the Leagues request gives a toast', async ({ page, context, setup }) => {
  await setup.logInNewAdmin(context);
  await failApiRequest(page, { path: LEAGUES_API_PATH });

  await page.goto(ROUTE);

  await expectToast(page, { message: LEAGUES_ERROR_TOAST });
});

test('PRO-07 an anonymous viewer goes to the login screen', async ({ page }) => {
  knownFailureOnAngularJs('W-03');

  await page.goto(ROUTE);

  await expectLoginRoute(page);
});

test('PRO-08 a Commissioner goes to the home screen', async ({ page, context, setup }) => {
  knownFailureOnAngularJs('W-03');
  await setup.logInNewCommissioner(context);

  await page.goto(ROUTE);

  await expect(page).toHaveURL('/home');
});
