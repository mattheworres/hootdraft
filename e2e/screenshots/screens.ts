import { expect, Locator, Page } from '@playwright/test';
import { ApiSetup, DraftStatus, LoggedInUser } from '../helpers/api';
import { boardPicks, boardRoute } from '../helpers/draft-board';
import { DraftRoute, draftIndexRoute, draftName } from '../helpers/draft-screen';
import { emailField } from '../helpers/form';
import { fulfillApiRequest } from '../helpers/intercept';
import { inviteDialogHeading, inviteFriendLink, profileHeading } from '../helpers/navigation';
import { completeRecaptcha, recaptchaCheckbox } from '../helpers/recaptcha';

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
        // The AngularJS toast fades in, and a capture during the fade leaves it out
        await page.getByText('We sent you an email to verify your address').waitFor();
        await expect(page.locator('.ng-animate')).toHaveCount(0);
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
  draftScreen('Home', () => '/home', 'In Progress'),
  {
    name: 'Profile',
    setup: async (api) => ({
      route: '/profile',
      user: await api.registerCommissioner(),
      loaded: profileHeading,
    }),
  },
  draftScreen('Draft, Complete', draftIndexRoute, 'Complete'),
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
