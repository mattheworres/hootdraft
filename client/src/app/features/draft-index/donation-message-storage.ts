// The keys and the JSON values of the AngularJS client's ngStorage, so that a hidden message stays hidden
const HIDDEN_KEY = 'ngStorage-hide_donation_prompt';
const SHOW_DATE_KEY = 'ngStorage-show_donation_prompt_date';

const DAYS_HIDDEN = 14;

export function showsDonationMessage(now = new Date()): boolean {
  const showDate = localStorage.getItem(SHOW_DATE_KEY);

  if (localStorage.getItem(HIDDEN_KEY) === null || showDate === null) {
    return true;
  }

  return now > new Date(JSON.parse(showDate) as string);
}

export function hideDonationMessage(now = new Date()): void {
  const showDate = new Date(now);
  showDate.setDate(showDate.getDate() + DAYS_HIDDEN);

  localStorage.setItem(HIDDEN_KEY, JSON.stringify(true));
  localStorage.setItem(SHOW_DATE_KEY, JSON.stringify(showDate));
}
