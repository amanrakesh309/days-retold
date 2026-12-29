import type { BookArtworkId } from '../domain/preferences';
import type { LibraryFile } from './library';

/** Presentation only: neither the original text nor search content is rewritten. */
export function entryCardTitle(text: string) {
  const line = text.trim().split(/\r?\n/u)[0] ?? '';
  const graphemes = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(line)].map(item => item.segment);
  if (graphemes.length <= 88) return line;
  const prefix = graphemes.slice(0, 88).join('');
  const boundary = prefix.search(/\s+\S*$/u);
  return (boundary > prefix.length * .6 ? prefix.slice(0, boundary) : prefix).trimEnd();
}
export function cardExcerpt(file: Pick<LibraryFile, 'kind' | 'title' | 'preview'>) {
  const text = file.preview.trim(); const title = file.title.trim();
  if (!title || !text.startsWith(title)) return text;
  const rest = text.slice(title.length);
  if (!rest || file.kind === 'entry' || /^\s/u.test(rest)) return rest.trimStart();
  return text;
}
export function cardArtwork(file: Pick<LibraryFile, 'kind' | 'style' | 'preview'>, preference: BookArtworkId = 'doors'): 'door' | 'kites' | 'book' {
  if (file.kind === 'book' || file.style === 'fantasy') return preference === 'quiet' ? 'book' : preference === 'kites' ? 'kites' : 'door';
  if (file.kind === 'entry') {
    if (/\bdoors?\b|दरवाज़|दरवाज|द्वार/iu.test(file.preview)) return 'door';
    if (/\bkites?\b|पतंग/iu.test(file.preview)) return 'kites';
  }
  return 'book';
}
