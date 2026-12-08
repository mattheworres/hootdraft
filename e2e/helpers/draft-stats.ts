import { Page } from '@playwright/test';
import { escapeRegExp } from './text';

export const statsPanel = (page: Page) => page.getByTestId('draft-stats-panel');
export const statsHeading = (page: Page) => statsPanel(page).getByRole('heading', { name: /Draft Statistics$/ });
export const statRows = (page: Page) => page.getByTestId('draft-stat').filter({ visible: true });

/** A Draft Stat row: the label, then the value. The screen puts them on two lines. */
export const stat = (label: string, value: string) => new RegExp(`^${label}:\\s+${escapeRegExp(value)}$`);
