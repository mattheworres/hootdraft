import { BrowserContext, Page } from '@playwright/test';
import { ApiSetup, Draft, LoggedInUser, Manager, unique } from '../helpers/api';
import { knownFailureOnAngularJs } from '../helpers/client';
import { stat, statRows, statsHeading } from '../helpers/draft-stats';
import { workingModal } from '../helpers/form';
import { failApiRequest, holdApiResponses } from '../helpers/intercept';
import { adminMenuButton, expectLoginRoute } from '../helpers/navigation';
import { expect, test } from '../helpers/test';
import { VISIBLE_TEXT } from '../helpers/text';
import { columnOnPage, leagueSearch, sortHeader } from '../helpers/table';
import { forgetDraftStats, setDraftStatsGeneratedTime, setPickDuration } from '../helpers/timestamps';
import { expectToast } from '../helpers/toast';

// Route group 8C of docs/flow-inventory.md. Each test name starts with the row ID.

const ROUTE = '/admin/stats';
const DRAFTS_API_PATH = 'admin/drafts';
const generatePath = (draft: Pick<Draft, 'id'>) => `admin/draft/${draft.id}/stats`;
const PAGE_SIZE = 15;
const NO_DRAFTS = 'No drafts here, chief.';
const REGENERATED_TOAST = 'Stats regenerated!';
const DRAFTS_ERROR_TOAST =
  'Unable to load drafts, check dev tools and report findings to the open source project (please!)';

const heading = (page: Page) => page.getByRole('heading', { name: 'Manage Draft Stats' });
const commissionerSearch = (page: Page) =>
  page.getByRole('textbox', { name: 'Search Commissioners...' }).filter({ visible: true });
const commissionerLabel = (page: Page) => page.getByTestId('commissioner-filter-label').filter({ visible: true });
const draftRows = (page: Page) =>
  page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Generate Stats' }) });
const draftRow = (page: Page, draft: Pick<Draft, 'name'>) =>
  draftRows(page).filter({ has: page.getByRole('link', { name: draft.name, exact: true }) });
const generateButton = (page: Page, draft: Pick<Draft, 'name'>) =>
  draftRow(page, draft).getByRole('button', { name: 'Generate Stats' });
const generatedCell = (page: Page, draft: Pick<Draft, 'name'>) =>
  draftRow(page, draft).getByRole('cell').nth(GENERATED_COLUMN);
const noDraftsHeading = (page: Page) => page.getByRole('heading', { name: NO_DRAFTS });
const pager = (page: Page) => page.getByTestId('stats-pager');

const tagged = (tag: string, suffix: string) => `${tag} ${suffix}`;

const shownDate = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 86_400_000).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
// The server clock sets the date, and the screen shows it as a UTC date. The test reads its own clock later. Across
// midnight UTC, or with the Docker clock behind, the server date is the day before.
const generatedJustNow = () => new RegExp(`^(?:${shownDate(0)}|${shownDate(1)})\\s+\\(view\\)$`);

/** A Complete Draft of one Round and two Managers. Its Draft Stats are made with the last Pick. */
function completeDraft(setup: ApiSetup, commissioner: LoggedInUser, name: string, league?: 'NFL' | 'NFLE') {
  return setup.createDraft(commissioner, { name, status: 'Complete', style: 'standard', rounds: 1, league });
}

async function draftWithoutStats(setup: ApiSetup, commissioner: LoggedInUser, name: string, league?: 'NFL' | 'NFLE') {
  const draft = await completeDraft(setup, commissioner, name, league);
  await forgetDraftStats(draft.id);

  return draft;
}

const logInAsAdmin = (context: BrowserContext, setup: ApiSetup) =>
  setup.logInNewAdmin(context, { name: unique('Admin') });

/** Opens the route and shows only the Drafts of the test, which must exist. The table filters after a delay. */
async function openStatsFor(page: Page, tag: string, count: number) {
  await page.goto(ROUTE);
  await leagueSearch(page).fill(tag);
  await expect(draftRows(page)).toHaveCount(count);
  await expect(draftRows(page).filter({ hasNotText: tag })).toHaveCount(0);
}

const NAME_COLUMN = 0;
const SPORT_COLUMN = 1;
const COMMISSIONER_COLUMN = 2;
const GENERATED_COLUMN = 3;

const columnOfDrafts = (page: Page, column: number) => columnOnPage(draftRows(page), column);

test('ADMSTATS-01 the table lists the Complete Drafts only, with Generate Stats in each row', async ({
  page,
  context,
  setup,
}) => {
  await logInAsAdmin(context, setup);
  const commissioner = await setup.registerCommissioner({ name: unique('Cm') });
  const tag = unique('Adm01');
  const withStats = await completeDraft(setup, commissioner, tagged(tag, 'With'));
  const never = await draftWithoutStats(setup, commissioner, tagged(tag, 'Never'));
  const inProgress = await setup.createDraft(commissioner, { name: tagged(tag, 'Going'), status: 'In Progress' });
  const settingUp = await setup.createDraft(commissioner, { name: tagged(tag, 'Setup') });
  await page.goto('/home');
  await adminMenuButton(page).click();
  const release = await holdApiResponses(page, { path: DRAFTS_API_PATH });

  await page.getByRole('link', { name: 'Draft Stats' }).click();

  await expect(page).toHaveURL(ROUTE);
  await expect(workingModal(page)).toBeVisible();
  release();
  await expect(workingModal(page)).toHaveCount(0);
  await expect(heading(page)).toBeVisible();
  await leagueSearch(page).fill(tag);
  await expect(draftRows(page)).toHaveCount(2);
  for (const column of ['League Name', 'Sport', 'Commissioner', 'When Generated']) {
    await expect(sortHeader(page, column)).toBeVisible();
  }
  await expect(draftRow(page, inProgress)).toHaveCount(0);
  await expect(draftRow(page, settingUp)).toHaveCount(0);

  const withRow = draftRow(page, withStats);
  await expect(withRow.getByRole('link', { name: withStats.name, exact: true })).toHaveAttribute(
    'href',
    `draft/${withStats.id}`,
  );
  await expect(withRow.getByRole('cell')).toHaveText(
    [withStats.name, 'NFL', commissioner.name, generatedJustNow(), /Generate Stats/],
    VISIBLE_TEXT,
  );
  await expect(withRow.getByRole('link', { name: 'view' })).toHaveAttribute('href', `draft/${withStats.id}/stats`);
  await expect(generateButton(page, withStats)).toBeVisible();

  await expect(generatedCell(page, never)).toHaveText('Never', VISIBLE_TEXT);
  await expect(draftRow(page, never).getByRole('link', { name: 'view' })).toBeHidden();
  await expect(generateButton(page, never)).toBeVisible();
});

test('ADMSTATS-02 Generate Stats on a Draft with "Never" makes real Draft Stats', async ({ page, context, setup }) => {
  knownFailureOnAngularJs('W-34');
  await logInAsAdmin(context, setup);
  const commissioner = await setup.registerCommissioner({ name: unique('Cm') });
  const tag = unique('Adm02');
  const draft = await draftWithoutStats(setup, commissioner, tagged(tag, 'Never'));
  const [first, second] = draft.managers;
  const picks: { player_id: number; manager_id: number }[] = await (
    await commissioner.api.get(`draft/${draft.id}/round/1/picks/selected`)
  ).json();
  const pickIdOf = (manager: Manager) => picks.find((pick) => Number(pick.manager_id) === manager.id)!.player_id;
  // 60 and 0 seconds are the two values that W-34 words wrongly
  await setPickDuration(pickIdOf(first), 60);
  await setPickDuration(pickIdOf(second), 0);
  await openStatsFor(page, tag, 1);
  await expect(generatedCell(page, draft)).toHaveText('Never', VISIBLE_TEXT);
  const release = await holdApiResponses(page, { method: 'POST', path: generatePath(draft) });

  await generateButton(page, draft).click();

  await expect(workingModal(page)).toBeVisible();
  release();
  await expectToast(page, { message: REGENERATED_TOAST });
  await expect(workingModal(page)).toHaveCount(0);
  await expect(draftRows(page)).toHaveCount(1);
  await expect(generatedCell(page, draft)).toHaveText(generatedJustNow(), VISIBLE_TEXT);

  await draftRow(page, draft).getByRole('link', { name: 'view' }).click();

  await expect(page).toHaveURL(`/draft/${draft.id}/stats`);
  await expect(statsHeading(page)).toBeVisible();
  // The API measures the drafting time against the wall clock, so it is a few seconds in words
  const fewSeconds = '(?:1 second|(?!1 )\\d+ seconds)';
  await expect(statRows(page)).toHaveText(
    [
      new RegExp(`^Time Spent Drafting:\\s+${fewSeconds}$`),
      stat('Longest Average Pick', `1 minute (${first.name})`),
      stat('Shortest Average Pick', `0 seconds (${second.name})`),
      stat('Longest Single Pick', `1 minute (${first.name})`),
      stat('Shortest Single Pick', `0 seconds (${second.name})`),
      stat('Average Pick', '30 seconds'),
      stat('Longest Round', '1 minute (1st round)'),
      stat('Shortest Round', '1 minute (1st round)'),
      stat('Most Drafted Team', 'Green Bay Packers (2 times)'),
      stat('Least Drafted Team', 'Green Bay Packers (2 times)'),
      stat('Most Drafted Position', 'Wide Receiver (2 times)'),
      stat('Least Drafted Position', 'Wide Receiver (2 times)'),
    ],
    VISIBLE_TEXT,
  );
});

test('ADMSTATS-03 Generate Stats on a Draft with Draft Stats makes them again', async ({ page, context, setup }) => {
  await logInAsAdmin(context, setup);
  const commissioner = await setup.registerCommissioner({ name: unique('Cm') });
  const tag = unique('Adm03');
  const draft = await completeDraft(setup, commissioner, tagged(tag, 'Again'));
  // A Complete Draft takes no edit, so the old Draft Stats are told apart by their date
  await setDraftStatsGeneratedTime(draft.id, { hours: 72 });
  await openStatsFor(page, tag, 1);
  await expect(generatedCell(page, draft)).toHaveText(/^\w+ \d+, \d{4}\s+\(view\)$/, VISIBLE_TEXT);
  await expect(generatedCell(page, draft)).not.toHaveText(generatedJustNow(), VISIBLE_TEXT);

  await generateButton(page, draft).click();

  await expectToast(page, { message: REGENERATED_TOAST });
  await expect(draftRows(page)).toHaveCount(1);
  await expect(generatedCell(page, draft)).toHaveText(generatedJustNow(), VISIBLE_TEXT);
  await draftRow(page, draft).getByRole('link', { name: 'view' }).click();
  await expect(statRows(page)).toHaveCount(12);
});

test('ADMSTATS-04 the search box filters by Draft name, each header sorts, and 15 rows show on a page', async ({
  page,
  context,
  setup,
}) => {
  await logInAsAdmin(context, setup);
  const tag = unique('Adm04');
  const commissioners = await Promise.all(
    ['Cm1', 'Cm2'].map((suffix) => setup.registerCommissioner({ name: tagged(tag, suffix) })),
  );
  const seeded: { draft: Draft; sport: string; commissioner: string; never: boolean }[] = [];

  for (let number = 1; number <= PAGE_SIZE + 1; number++) {
    const commissioner = commissioners[number % 2];
    const sport = number % 3 === 0 ? 'NFLE' : 'NFL';
    const name = tagged(tag, `D${String(number).padStart(2, '0')}`);
    const never = number % 4 === 0;
    const draft = never
      ? await draftWithoutStats(setup, commissioner, name, sport)
      : await completeDraft(setup, commissioner, name, sport);
    seeded.push({ draft, sport, commissioner: commissioner.name, never });
  }
  await page.goto(ROUTE);
  await leagueSearch(page).fill(tag);
  await expect(draftRows(page)).toHaveCount(PAGE_SIZE);

  await leagueSearch(page).fill(tagged(tag, 'D03'));
  await expect(draftRows(page)).toHaveCount(1);
  await expect(draftRow(page, seeded[2].draft)).toBeVisible();
  await leagueSearch(page).fill(tag);
  await expect(draftRows(page)).toHaveCount(PAGE_SIZE);

  await expect(pager(page)).toBeVisible();
  await pager(page).getByText('2', { exact: true }).click();
  await expect(draftRows(page)).toHaveCount(1);
  await pager(page).getByText('1', { exact: true }).click();
  await expect(draftRows(page)).toHaveCount(PAGE_SIZE);

  const sortedBy = (key: (item: (typeof seeded)[number]) => string) => {
    const ascending = seeded.map(key).sort();

    return { ascending: ascending.slice(0, PAGE_SIZE), descending: [...ascending].reverse().slice(0, PAGE_SIZE) };
  };
  const columns = [
    { name: 'League Name', column: NAME_COLUMN, ...sortedBy((item) => item.draft.name) },
    { name: 'Sport', column: SPORT_COLUMN, ...sortedBy((item) => item.sport) },
    { name: 'Commissioner', column: COMMISSIONER_COLUMN, ...sortedBy((item) => item.commissioner) },
  ];

  for (const { name, column, ascending, descending } of columns) {
    await sortHeader(page, name).click();
    await expect.poll(() => columnOfDrafts(page, column)).toEqual(ascending);
    await sortHeader(page, name).click();
    await expect.poll(() => columnOfDrafts(page, column)).toEqual(descending);
  }

  // "Never" counts as the oldest date
  const neverCount = seeded.filter((item) => item.never).length;
  const generatedKinds = async () =>
    (await columnOfDrafts(page, GENERATED_COLUMN)).map((cell) => (cell.startsWith('Never') ? 'never' : 'date'));
  await sortHeader(page, 'When Generated').click();
  await expect
    .poll(generatedKinds)
    .toEqual([...Array(neverCount).fill('never'), ...Array(PAGE_SIZE - neverCount).fill('date')]);
  await sortHeader(page, 'When Generated').click();
  await expect
    .poll(generatedKinds)
    .toEqual([...Array(PAGE_SIZE - neverCount + 1).fill('date'), ...Array(neverCount - 1).fill('never')]);
});

test('ADMSTATS-05 the Commissioner search keeps only the Drafts of the chosen Commissioner', async ({
  page,
  context,
  setup,
}) => {
  await logInAsAdmin(context, setup);
  const tag = unique('Adm05');
  const [first, second] = await Promise.all(
    ['Cm1', 'Cm2'].map((suffix) => setup.registerCommissioner({ name: tagged(tag, suffix) })),
  );
  const firstDraft = await completeDraft(setup, first, tagged(tag, 'First'));
  const secondDraft = await completeDraft(setup, second, tagged(tag, 'Second'));
  await openStatsFor(page, tag, 2);

  await commissionerSearch(page).fill(second.name);
  await page.getByRole('option', { name: second.name }).click();

  await expect(commissionerLabel(page)).toContainText(second.name);
  await expect(draftRows(page)).toHaveCount(1);
  await expect(draftRow(page, secondDraft)).toBeVisible();
  await expect(draftRow(page, firstDraft)).toHaveCount(0);
});

test('ADMSTATS-06 an API error on the Drafts request gives a toast and the empty table', async ({
  page,
  context,
  setup,
}) => {
  await logInAsAdmin(context, setup);
  await failApiRequest(page, { path: DRAFTS_API_PATH });

  await page.goto(ROUTE);

  await expectToast(page, { message: DRAFTS_ERROR_TOAST });
  await expect(noDraftsHeading(page)).toBeVisible();
});

test('ADMSTATS-06 an API error on the generate request gives a toast with the API message', async ({
  page,
  context,
  setup,
}) => {
  await logInAsAdmin(context, setup);
  const commissioner = await setup.registerCommissioner({ name: unique('Cm') });
  const tag = unique('Adm06');
  const draft = await draftWithoutStats(setup, commissioner, tagged(tag, 'Never'));
  await openStatsFor(page, tag, 1);
  await failApiRequest(page, {
    method: 'POST',
    path: generatePath(draft),
    status: 409,
    body: { error: 'Stats can only be calculated for a completed draft.' },
  });

  await generateButton(page, draft).click();

  await expectToast(page, {
    message: 'Unable to regenerate stats: Stats can only be calculated for a completed draft.',
  });
  await expect(workingModal(page)).toHaveCount(0);
  await expect(generatedCell(page, draft)).toHaveText('Never', VISIBLE_TEXT);
});

test('ADMSTATS-07 an anonymous viewer goes to the login screen', async ({ page }) => {
  knownFailureOnAngularJs('W-03');

  await page.goto(ROUTE);

  await expectLoginRoute(page);
});

test('ADMSTATS-08 a Commissioner goes to the home screen', async ({ page, context, setup }) => {
  knownFailureOnAngularJs('W-03');
  await setup.logInNewCommissioner(context);

  await page.goto(ROUTE);

  await expect(page).toHaveURL('/home');
});
