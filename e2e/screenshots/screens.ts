import { expect, Locator, Page } from '@playwright/test';
import { ApiSetup, DraftStatus, LoggedInUser, unique } from '../helpers/api';
import { boardPicks, boardRoute } from '../helpers/draft-board';
import {
  DraftRoute,
  draftIndexRoute,
  draftName,
  draftPasswordHeading,
  LOAD_WARNING,
  pickRows,
  toolboxButton,
  toolboxMenu,
  visiblePanel,
} from '../helpers/draft-screen';
import { emailField } from '../helpers/form';
import { failApiRequest, fulfillApiRequest } from '../helpers/intercept';
import { homeHeading, inviteDialogHeading, inviteFriendLink, profileHeading } from '../helpers/navigation';
import { linkPath, readResetKey, withWrongKey } from '../helpers/mailpit';
import { completeRecaptcha, recaptchaCheckbox } from '../helpers/recaptcha';
import { draftRows, leagueSearch } from '../helpers/table';

/** What the capture of one screen needs. Both clients use the same value, so they show the same data. */
export interface ScreenState {
  route: string;
  /** The viewer is this user. Default: anonymous. */
  user?: LoggedInUser;
  /** Visible when the screen has loaded its data. */
  loaded: (page: Page) => Locator;
  /** Areas that differ between two captures of one client, such as a running Pick Timer. The report paints them over. */
  mask?: (page: Page) => Locator[];
  /** Runs once the screen has loaded, for a screen that shows only after a click, such as a dialog. */
  step?: (page: Page) => Promise<void>;
  /** Overrides the 30 second test timeout, for a screen whose step takes real time, such as five failed polls. */
  timeoutMs?: number;
}

export interface Screen {
  /** The heading in the report. Each screen has its own name. */
  name: string;
  /** Creates the state of the screen through the API. */
  setup: (api: ApiSetup) => Promise<ScreenState>;
}

/** A screen of a Draft that a Commissioner created in this status. Both clients show the Draft by its name. */
const draftScreen = (name: string, route: DraftRoute, status: DraftStatus): Screen => ({
  name,
  setup: async (api) => {
    const draft = await api.createDraft(await api.registerCommissioner(), { status });

    return { route: route(draft), loaded: (page) => draftName(page, draft) };
  },
});

const SCREEN_MANAGERS = ['Ann', 'Bob', 'Cat'];

interface DraftIndexOptions {
  /** The viewer is the Commissioner of the Draft. Default: anonymous. */
  asCommissioner?: boolean;
  managers?: string[];
  selectedPicks?: number;
  step?: ScreenState['step'];
}

/** What shows last on the Draft index of each Draft status: its data loads after the Draft. */
function draftIndexData(page: Page, status: DraftStatus, options: DraftIndexOptions): Locator {
  const { asCommissioner, managers, selectedPicks } = options;

  if (status === 'Setting Up') {
    const panel = visiblePanel(page, 'draft-order-panel');

    // AngularJS keeps the empty text of the other viewer in the panel, hidden
    const emptyText = asCommissioner ? /There are no managers/ : /has not added/;

    return panel.getByText(managers ? managers[0] : emptyText);
  }

  if (status === 'Complete') {
    return pickRows(visiblePanel(page, 'round-picks-panel')).first();
  }

  const lastPicks = visiblePanel(page, 'last-picks-panel');

  return selectedPicks ? pickRows(lastPicks).first() : lastPicks.getByText('No picks have been made yet...');
}

const draftIndexScreen = (name: string, status: DraftStatus, options: DraftIndexOptions = {}): Screen => ({
  name,
  setup: async (api) => {
    const commissioner = await api.registerCommissioner();
    const draft = await api.createDraft(commissioner, { status, managers: options.managers });
    await api.addPicks(commissioner, draft, options.selectedPicks ?? 0);

    return {
      route: draftIndexRoute(draft),
      user: options.asCommissioner ? commissioner : undefined,
      loaded: (page) => draftIndexData(page, status, options),
      step: async (page) => {
        if (status === 'In Progress') {
          await pickRows(visiblePanel(page, 'upcoming-picks-panel')).first().waitFor();
        }
        await options.step?.(page);
      },
    };
  },
});

async function openToolbox(page: Page): Promise<void> {
  await toolboxButton(page).click();
  await toolboxMenu(page).getByRole('link').first().waitFor();
}

async function waitForSettledToast(page: Page, text: string): Promise<void> {
  // The AngularJS toast fades in, and a capture during the fade leaves it out. It shows some toasts twice
  await page.getByText(text, { exact: true }).first().waitFor();
  await expect(page.locator('.ng-animate')).toHaveCount(0);
}

async function emailWithResetKey(api: ApiSetup, invited: boolean): Promise<string> {
  const commissioner = await api.registerCommissioner();

  if (invited) {
    return (await api.inviteUser(commissioner)).email;
  }

  await api.requestPasswordReset(commissioner);

  return commissioner.email;
}

async function emailedRoute(email: string, { wrongKey = false } = {}): Promise<string> {
  const path = linkPath((await readResetKey(email)).link);

  return wrongKey ? withWrongKey(path) : path;
}

const passwordLinkScreen = (
  name: string,
  heading: string,
  options: { invited: boolean; wrongKey: boolean },
): Screen => ({
  name,
  setup: async (api) => {
    const email = await emailWithResetKey(api, options.invited);

    return {
      route: await emailedRoute(email, options),
      loaded: (page) => page.getByRole('heading', { name: heading }),
    };
  },
});

/** The home screen with a search that matches no Draft. Only a Commissioner sees the link to create one. */
const emptyHomeScreen = (name: string, viewer: 'anonymous' | 'commissioner'): Screen => ({
  name,
  setup: async (api) => {
    // The same text on both clients
    const noMatch = unique('No such draft');

    return {
      route: '/home',
      user: viewer === 'commissioner' ? await api.registerCommissioner() : undefined,
      loaded: homeHeading,
      step: async (page) => {
        await leagueSearch(page).fill(noMatch);
        await page.getByRole('heading', { name: 'No drafts here, chief.' }).waitFor();
      },
    };
  },
});

/** The screens of the report. e2e/README.md states how to add one. */
export const SCREENS: Screen[] = [
  {
    name: 'Login',
    setup: async () => ({
      route: '/login',
      loaded: (page) => page.getByRole('heading', { name: 'Commissioner Login' }),
    }),
  },
  {
    name: 'Invite New User dialog',
    setup: async (api) => ({
      route: '/home',
      user: await api.registerCommissioner(),
      loaded: (page) => inviteFriendLink(page),
      step: async (page) => {
        await inviteFriendLink(page).click();
        await inviteDialogHeading(page).waitFor();
      },
    }),
  },
  {
    name: 'Register',
    setup: async () => ({
      route: '/register',
      loaded: recaptchaCheckbox,
      // Google draws the box in its own frame
      mask: (page) => [page.locator('iframe')],
    }),
  },
  {
    name: 'Register, Registration Almost Complete',
    setup: async () => ({
      route: '/register',
      loaded: recaptchaCheckbox,
      step: async (page) => {
        // Both clients send the same name and email, so the request must not create the account
        await fulfillApiRequest(page, { method: 'POST', path: 'register' }, { success: true, errors: [] });
        await emailField(page).fill('registrant@example.com');
        await page.getByTestId('register-name').fill('Registrant');
        await page.getByTestId('register-password').fill('registrant-password');
        await page.getByTestId('register-confirm-password').fill('registrant-password');
        await completeRecaptcha(page);
        await page.getByRole('button', { name: /^Register/ }).click();
        await page.getByRole('heading', { name: 'Registration Almost Complete!' }).waitFor();
        await waitForSettledToast(page, 'We sent you an email to verify your address');
      },
    }),
  },
  {
    name: 'Verify Email, refused link',
    setup: async () => ({
      route: '/verify/nobody@example.com/wrong-key',
      loaded: (page) => page.getByRole('heading', { name: 'Unable to Verify Your Email' }),
    }),
  },
  {
    name: 'Lost Password',
    setup: async () => ({
      route: '/lostPassword',
      loaded: recaptchaCheckbox,
      mask: (page) => [page.locator('iframe')],
    }),
  },
  {
    name: 'Lost Password, Reset Password Email Sent',
    setup: async () => ({
      route: '/lostPassword',
      loaded: recaptchaCheckbox,
      step: async (page) => {
        await fulfillApiRequest(page, { method: 'POST', path: 'lostPassword' }, { success: true, errors: [] });
        await emailField(page).fill('lost@example.com');
        await completeRecaptcha(page);
        await page.getByRole('button', { name: /^Reset Password/ }).click();
        await page.getByRole('heading', { name: 'Reset Password Email Sent' }).waitFor();
        await waitForSettledToast(page, 'Reset password email sent');
      },
    }),
  },
  passwordLinkScreen('Reset Password', 'Reset Password', { invited: false, wrongKey: false }),
  passwordLinkScreen('Reset Password, Bad Reset Key', 'Bad Reset Key', { invited: false, wrongKey: true }),
  passwordLinkScreen('Invite Setup', 'Set Your Password', { invited: true, wrongKey: false }),
  passwordLinkScreen('Invite Setup, Bad Reset Key', 'Bad Reset Key', { invited: true, wrongKey: true }),
  draftScreen('Home', () => '/home', 'In Progress'),
  {
    // The table lists each Draft of the database, so the search keeps only the Drafts of this screen
    name: 'Home, Drafts in each status',
    setup: async (api) => {
      const commissioner = await api.registerCommissioner();
      const tag = unique('Home screen');
      await api.createDraft(commissioner, { name: `${tag} Setting Up`, rounds: 1, league: 'MLB' });
      await api.createDraft(commissioner, {
        name: `${tag} Locked`,
        rounds: 1,
        status: 'In Progress',
        password: 'secret-pw',
      });
      await api.createDraft(commissioner, { name: `${tag} Done`, rounds: 1, status: 'Complete' });

      return {
        route: '/home',
        loaded: homeHeading,
        step: async (page) => {
          await leagueSearch(page).fill(tag);
          await expect(draftRows(page)).toHaveCount(3);
        },
      };
    },
  },
  emptyHomeScreen('Home, no Drafts, anonymous', 'anonymous'),
  emptyHomeScreen('Home, no Drafts, Commissioner', 'commissioner'),
  {
    name: 'Profile',
    setup: async (api) => ({
      route: '/profile',
      user: await api.registerCommissioner(),
      loaded: profileHeading,
    }),
  },
  {
    name: 'Profile, email change warning',
    setup: async (api) => ({
      route: '/profile',
      user: await api.registerCommissioner(),
      loaded: profileHeading,
      step: async (page) => {
        await emailField(page).fill('changed@example.com');
        await page.getByTestId('email-change-warning').waitFor();
      },
    }),
  },
  draftIndexScreen('Draft, Setting Up', 'Setting Up'),
  draftIndexScreen('Draft, Setting Up with Managers', 'Setting Up', { managers: SCREEN_MANAGERS }),
  draftIndexScreen('Draft, Setting Up with Managers, Commissioner', 'Setting Up', {
    managers: SCREEN_MANAGERS,
    asCommissioner: true,
  }),
  draftIndexScreen('Draft, In Progress', 'In Progress'),
  draftIndexScreen('Draft, In Progress with Picks', 'In Progress', { selectedPicks: 3 }),
  draftIndexScreen('Draft, Complete', 'Complete'),
  draftIndexScreen('Draft, In Progress, Commissioner', 'In Progress', { asCommissioner: true }),
  draftIndexScreen('Draft, Commissioner Toolbox, Setting Up', 'Setting Up', {
    asCommissioner: true,
    step: openToolbox,
  }),
  draftIndexScreen('Draft, Commissioner Toolbox, In Progress', 'In Progress', {
    asCommissioner: true,
    step: openToolbox,
  }),
  draftIndexScreen('Draft, Commissioner Toolbox, Complete', 'Complete', {
    asCommissioner: true,
    step: openToolbox,
  }),
  {
    name: 'Unable to load draft',
    setup: async () => ({
      // No Draft has this ID. AngularJS never shows the panel (W-07), so the two clients differ here
      route: '/draft/2147483647',
      loaded: (page) => page.getByText(LOAD_WARNING, { exact: true }).first(),
      step: (page) => waitForSettledToast(page, LOAD_WARNING),
    }),
  },
  {
    name: 'Draft Locked',
    setup: async (api) => {
      const commissioner = await api.registerCommissioner();
      const draft = await api.createDraft(commissioner, { status: 'In Progress', password: 'secret-pw' });

      return {
        route: draftIndexRoute(draft),
        // The Draft Password dialog opens by itself on a locked Draft
        loaded: draftPasswordHeading,
      };
    },
  },
  {
    name: 'Connection Issues',
    setup: async (api) => {
      const draft = await api.createDraft(await api.registerCommissioner(), { status: 'In Progress' });

      return {
        route: draftIndexRoute(draft),
        loaded: (page) => draftName(page, draft),
        // Five real polls take about 14 seconds on each of the two captures
        timeoutMs: 90_000,
        // The warning toast of the failed polls may show in one capture and not the other
        mask: (page) => [page.locator('#toast-container')],
        step: async (page) => {
          // Each poll fails; after five, the panel shows and polling stops (DRAFT-12)
          await failApiRequest(page, { path: `draft/${draft.id}` });
          await page.getByRole('heading', { name: 'Connection Issues' }).waitFor({ timeout: 30_000 });
        },
      };
    },
  },
  {
    name: 'Draft Board, In Progress',
    setup: async (api) => {
      const commissioner = await api.registerCommissioner();
      const draft = await api.createDraft(commissioner, { status: 'In Progress' });
      await api.addPick(commissioner, draft);

      return { route: boardRoute(draft), loaded: (page) => boardPicks(page).first() };
    },
  },
];
