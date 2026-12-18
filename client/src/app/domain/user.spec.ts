import { isNewEmail } from './user';

describe('isNewEmail', () => {
  it('is false for the saved address', () => {
    expect(isNewEmail('ann@example.com', 'ann@example.com')).toBe(false);
  });

  it('is false for a change of letter case only, as the server ignores case (PROFILE-04)', () => {
    expect(isNewEmail('ann@example.com', 'Ann@Example.com')).toBe(false);
  });

  it('is true for another address', () => {
    expect(isNewEmail('ann@example.com', 'bo@example.com')).toBe(true);
  });

  it('is false before the profile loads', () => {
    expect(isNewEmail('', 'ann@example.com')).toBe(false);
  });

  it('is false while the field holds an invalid address, which the form gives as an empty value', () => {
    expect(isNewEmail('ann@example.com', '')).toBe(false);
  });
});
