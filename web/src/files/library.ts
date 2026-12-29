import type { LibrarySnapshot } from '../storage/repository';
import type { Language, StoryStyle } from '../../../contracts/api';
import { isoDay } from '../domain/calendar';
import { entryCardTitle } from './card-content';
import { storyPath } from '../diary/story-path';

export type FileKind = 'entry' | 'story' | 'book';
export interface LibraryFile { key: string; kind: FileKind; title: string; preview: string; date: string; href: string; style?: StoryStyle; languages: Language[]; chapters?: { number: number; title: string; href: string }[] }
export interface FileFilters { query: string; from: string; to: string; style: string; language: string; order: 'newest' | 'oldest' }
export const emptyFilters: FileFilters = { query: '', from: '', to: '', style: '', language: '', order: 'newest' };
export function libraryFiles(snapshot: LibrarySnapshot, path: (pathname: string, entryId?: string) => string): LibraryFile[] {
  const sources = new Map(snapshot.entries.map(entry => [entry.entryId, entry]));
  const rows: LibraryFile[] = snapshot.entries.map(entry => ({ key: `entry:${entry.entryId}`, kind: 'entry', title: entryCardTitle(entry.originalText ?? ''), preview: entry.originalText ?? '', date: entry.localDate, href: path('/today', entry.entryId), languages: [] }));
  for (const take of snapshot.takes) {
    const entry = sources.get(take.entryId); if (!entry) continue;
    rows.push({ key: `story:${take.takeId}`, kind: 'story', title: take.title, preview: take.scene, date: entry.localDate, href: storyPath(path('/diary', take.entryId), 'story', take.style), style: take.style, languages: [...new Set([take.language, ...(take.translation ? [take.translation.language] : [])])] });
  }
  const latest = snapshot.chapters.at(-1);
  if (latest) rows.push({ key: `book:${snapshot.diary.diaryId}`, kind: 'book', title: latest.memory.bookTitle, preview: latest.memory.recap, date: isoDay(new Date(latest.acceptedAt)), href: path('/book'), chapters: snapshot.chapters.map(chapter => { const query = new URLSearchParams(path('/book').split('?')[1]); query.set('chapter', String(chapter.number)); return { number: chapter.number, title: snapshot.takes.find(take => take.takeId === chapter.takeId)!.title, href: `/book?${query}` }; }), languages: [...new Set(snapshot.chapters.flatMap(chapter => rows.find(row => row.key === `story:${chapter.takeId}`)?.languages ?? []))] });
  return rows;
}
export function filterLibrary(files: LibraryFile[], kind: string, filters: FileFilters) {
  const query = filters.query.trim().toLocaleLowerCase();
  return files.filter(file => (!kind || file.kind === kind) && (!query || `${file.title}\n${file.preview}`.toLocaleLowerCase().includes(query))
    && (!filters.from || file.date >= filters.from) && (!filters.to || file.date <= filters.to)
    && (!filters.style || file.style === filters.style) && (!filters.language || file.languages.includes(filters.language as Language)))
    .sort((a,b) => (filters.order === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) || a.key.localeCompare(b.key));
}
