import { hideDonationMessage, showsDonationMessage } from './donation-message-storage';

const NOW = new Date('2026-12-01T10:00:00Z');
const daysAfter = (days: number) => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);

describe('the donation message', () => {
  beforeEach(() => localStorage.clear());

  it('shows to a viewer who did not hide it', () => {
    expect(showsDonationMessage(NOW)).toBe(true);
  });

  it('stays hidden for 14 days', () => {
    hideDonationMessage(NOW);

    expect(showsDonationMessage(daysAfter(13))).toBe(false);
    expect(showsDonationMessage(daysAfter(15))).toBe(true);
  });

  // ngStorage writes each value as JSON, so the date has quotes (node_modules/ngstorage, angular.toJson)
  it('stays hidden when the AngularJS client hid it', () => {
    localStorage.setItem('ngStorage-hide_donation_prompt', 'true');
    localStorage.setItem('ngStorage-show_donation_prompt_date', '"2026-12-10T10:00:00.000Z"');

    expect(showsDonationMessage(NOW)).toBe(false);
  });

  it('writes what the AngularJS client reads', () => {
    hideDonationMessage(NOW);

    expect(localStorage.getItem('ngStorage-hide_donation_prompt')).toBe('true');
    expect(localStorage.getItem('ngStorage-show_donation_prompt_date')).toBe(
      '"2026-12-15T10:00:00.000Z"',
    );
  });

  it('shows when the stored date is missing', () => {
    localStorage.setItem('ngStorage-hide_donation_prompt', 'true');

    expect(showsDonationMessage(NOW)).toBe(true);
  });
});
