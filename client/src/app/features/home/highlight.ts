export interface HighlightPart {
  text: string;
  matched: boolean;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');

/** Splits `text` around each case-insensitive match of `query`, as the uib-typeahead highlight does. */
export function highlightParts(text: string, query: string): HighlightPart[] {
  if (query === '') {
    return [{ text, matched: false }];
  }

  // With a capture group, split() keeps the matches at the odd indexes
  return text
    .split(new RegExp(`(${escapeRegExp(query)})`, 'i'))
    .map((part, index) => ({ text: part, matched: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}
