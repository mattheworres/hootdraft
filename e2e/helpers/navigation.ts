import { Locator, Page } from '@playwright/test';
import { expect } from './test';

/** The link in the navigation that shows the logged-in user's name and opens the profile. */
export function userLink(page: Page, name: string) {
  return page.getByRole('link', { name });
}

/** The heading of the profile screen. */
export function profileHeading(page: Page) {
  return page.getByRole('heading', { name: 'Update User Profile' });
}

/** The heading of the home screen. */
export function homeHeading(page: Page) {
  return page.getByRole('heading', { name: 'Welcome to Hoot Draft!' });
}

/** The menu button of the top navigation bar that only an Admin sees. */
export function adminMenuButton(page: Page) {
  return page.getByRole('button', { name: 'Admin Stuff' });
}

/** Checks that the client went to the login screen. */
export async function expectLoginRoute(page: Page): Promise<void> {
  await expect(page).toHaveURL('/login');
}

/** The logo link of the top navigation bar. It opens /home. */
export function logoLink(page: Page) {
  return page.getByRole('link', { name: 'Hoot Draft' });
}

/** Checks that the footer is hidden. Call it once the screen has loaded, or the check passes on an empty page. */
export async function expectFooterHidden(page: Page): Promise<void> {
  await expect(page.getByRole('link', { name: 'GNU GPL3 License' })).toBeHidden();
}

/** The link in the navigation that opens the "Invite New User" dialog. */
export function inviteFriendLink(page: Page) {
  return page.getByRole('link', { name: 'Invite A Friend' });
}

/** The heading of the "Invite New User" dialog. */
export function inviteDialogHeading(page: Page) {
  return page.getByRole('dialog').getByRole('heading', { name: 'Invite New User' });
}

export interface MenuRoute {
  /** The name of the link in the menu. */
  link: string;
  url: RegExp;
}

/**
 * Selects each link of an open menu in turn and checks the route. The menu must be open when the call starts.
 * `reopen` opens it again after each link, because a link closes it.
 */
export async function expectMenuLinksOpenRoutes(
  page: Page,
  menu: { linkByName: (name: string) => Locator; reopen: () => Promise<void> },
  routes: MenuRoute[],
): Promise<void> {
  for (const { link, url } of routes) {
    await menu.linkByName(link).click();
    await expect(page).toHaveURL(url);
    await menu.reopen();
  }
}
