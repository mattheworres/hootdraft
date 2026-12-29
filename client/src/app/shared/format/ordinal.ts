const SUFFIXES: Record<Intl.LDMLPluralRule, string> = {
  one: 'st',
  two: 'nd',
  few: 'rd',
  other: 'th',
  zero: 'th',
  many: 'th',
};

const RULES = new Intl.PluralRules('en-US', { type: 'ordinal' });

/** "1st", "2nd", "3rd", "4th" */
export const ordinal = (number: number): string => `${number}${SUFFIXES[RULES.select(number)]}`;
