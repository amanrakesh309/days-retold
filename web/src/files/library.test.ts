import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { DiaryDatabase, DiaryRepository } from '../storage';
import { emptyFilters, filterLibrary, libraryFiles } from './library';

it('builds actual entry/story/book links and filters dates, prose, styles and saved translation languages locally', async () => {
  const db = new DiaryDatabase(`files-model-${crypto.randomUUID()}`); const repository = new DiaryRepository(db);
  try {
    const diary = await repository.openWorkspace('mock', 'sample');
    const snapshot = await repository.getLibrarySnapshot(diary.diaryId);
    const files = libraryFiles(snapshot, (route, entry) => route + '?workspace=sample' + (entry ? `&entry=${entry}` : ''));
    expect(files.filter(file => file.kind === 'entry')).toHaveLength(snapshot.entries.length);
    expect(files.filter(file => file.kind === 'story')).toHaveLength(snapshot.takes.length);
    expect(files.filter(file => file.kind === 'book')).toHaveLength(1);
    expect(files.every(file => file.href.includes('workspace=sample'))).toBe(true);
    const fantasy = filterLibrary(files, 'story', { ...emptyFilters, style: 'fantasy', language: 'hi-IN' });
    expect(fantasy.length).toBeGreaterThan(0);
    expect(fantasy.every(file => file.style === 'fantasy' && file.languages.includes('hi-IN'))).toBe(true);
    const one = files.find(file => file.kind === 'story')!;
    expect(filterLibrary(files, 'story', { ...emptyFilters, query: one.title, from: one.date, to: one.date }).some(file => file.key === one.key)).toBe(true);
    expect(filterLibrary(files, '', { ...emptyFilters, from: '2099-01-01' })).toEqual([]);
    expect(filterLibrary(files, '', { ...emptyFilters, order: 'oldest' }).map(file => file.date)).toEqual(files.map(file => file.date).sort());
  } finally { await db.delete(); }
});
