import { formatDraftTime } from './draft-time';
import { ordinal } from './ordinal';

describe('ordinal', () => {
  it.each([
    [1, '1st'],
    [2, '2nd'],
    [3, '3rd'],
    [4, '4th'],
    [11, '11th'],
    [12, '12th'],
    [13, '13th'],
    [21, '21st'],
    [111, '111th'],
    [112, '112th'],
  ])('writes %i as %s', (number, text) => {
    expect(ordinal(number)).toBe(text);
  });
});

// Local dates, so that the result does not depend on the time zone of the test
describe('formatDraftTime', () => {
  it('writes a morning time as the AngularJS client does', () => {
    expect(formatDraftTime(new Date(2026, 11, 1, 0, 5))).toBe(
      'Tuesday, December 1st 2026, 12:05 am',
    );
  });

  it('writes an afternoon time', () => {
    expect(formatDraftTime(new Date(2027, 0, 22, 13, 40))).toBe(
      'Friday, January 22nd 2027, 1:40 pm',
    );
  });
});
