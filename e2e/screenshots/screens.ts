import { Locator, Page } from '@playwright/test';
import { ApiSetup, DraftStatus, LoggedInUser } from '../helpers/api';
import { boardPicks, boardRoute } from '../helpers/draft-board';
import { DraftRoute, draftIndexRoute, draftName } from '../helpers/draft-screen';
import { inviteDialogHeading, inviteFriendLink, profileHeading } from '../helpers/navigation';
import { recaptchaCheckbox } from '../helpers/recaptcha';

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
