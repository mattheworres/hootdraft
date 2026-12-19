import { highlightParts } from './highlight';

describe('highlightParts', () => {
  it('returns the whole text when nothing is typed', () => {
    expect(highlightParts('Ann', '')).toEqual([{ text: 'Ann', matched: false }]);
  });

  it('marks each match, whatever the case', () => {
    expect(highlightParts('Ann Annie', 'an')).toEqual([
      { text: 'An', matched: true },
      { text: 'n ', matched: false },
      { text: 'An', matched: true },
      { text: 'nie', matched: false },
    ]);
  });

  it('matches the typed text literally', () => {
    expect(highlightParts('axb a.b', 'a.b')).toEqual([
      { text: 'axb ', matched: false },
      { text: 'a.b', matched: true },
    ]);
  });
});
