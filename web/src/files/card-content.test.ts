import { expect, it } from 'vitest';
import { cardExcerpt, entryCardTitle } from './card-content';
import { emptyFilters, filterLibrary, type LibraryFile } from './library';

it('shows the entry heading once and starts its card excerpt at the remaining words', () => {
  const source = 'A letter beside Blue Door.\n\nI did not open it.';
  const title = entryCardTitle(source);
  expect(title).toBe('A letter beside Blue Door.');
  expect(cardExcerpt({ kind: 'entry', title, preview: source })).toBe('I did not open it.');
  expect(cardExcerpt({ kind: 'entry', title, preview: title })).toBe('');
  expect(cardExcerpt({ kind: 'entry', title, preview: `${title}\n${title}` })).toBe(title);
  expect(source).toBe('A letter beside Blue Door.\n\nI did not open it.');
});
it('limits headings at grapheme and word boundaries while retaining the entire searchable source', () => {
  const source = `${'नहीं 👩🏽‍💻 '.repeat(20)}Blue Door stayed closed.`;
  const title = entryCardTitle(source);
  expect([...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(title)].length).toBeLessThanOrEqual(88);
  expect(source.startsWith(title)).toBe(true); expect(title).not.toMatch(/[\uD800-\uDBFF]$/u);
  const file: LibraryFile = { key: 'entry:fixture', kind: 'entry', title, preview: source, date: '2026-12-29', href: '/today?entry=fixture', languages: [] };
  expect(filterLibrary([file], '', { ...emptyFilters, query: 'Blue Door stayed closed' })).toEqual([file]);
  expect(file.preview).toBe(source);
});
it('removes only an exact repeated story heading and keeps different or similarly named prose', () => {
  expect(cardExcerpt({ kind: 'story', title: 'Blue Door', preview: 'Blue Door\nThe bell did not ring.' })).toBe('The bell did not ring.');
  expect(cardExcerpt({ kind: 'story', title: 'Blue Door', preview: 'Blue Doorway stayed closed.' })).toBe('Blue Doorway stayed closed.');
});
