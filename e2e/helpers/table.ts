import { Locator, Page } from '@playwright/test';
import { escapeRegExp } from './text';

/** The "Search Leagues..." box of a Draft table: the home page and the Admin Draft Stats screen. */
export const leagueSearch = (page: Page) => page.getByRole('textbox', { name: 'Search Leagues...' });

/** The Draft rows of the table on the home screen. */
export const draftRows = (page: Page) => page.getByTestId('draft-row');

// The sort icons are part of the accessible name of a header
export const sortHeader = (page: Page, name: string) =>
  page.getByRole('columnheader', { name: new RegExp(`${escapeRegExp(name)}$`) });

/** The visible text of one cell in each of the rows, in table order. `column` counts from 0. */
export function columnOnPage(rows: Locator, column: number): Promise<string[]> {
  return rows.evaluateAll(
    (elements, index) => elements.map((row) => (row.querySelectorAll('td')[index] as HTMLElement).innerText.trim()),
    column,
  );
}
