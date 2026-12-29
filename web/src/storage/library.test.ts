import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { DiaryDatabase } from './database';
import { DiaryRepository } from './repository';
let db: DiaryDatabase; let repository: DiaryRepository;
beforeEach(() => { db = new DiaryDatabase(`calendar-library-${crypto.randomUUID()}`); repository = new DiaryRepository(db); });
afterEach(async () => { await db.delete(); });

it('reads only committed originals and current retellings from the selected workspace', async () => {
  const sample = await repository.openWorkspace('mock', 'sample');
  const personal = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(personal.diaryId, '');
  const draft = await repository.createDraft(personal.diaryId, '2026-12-28');
  const entry = await repository.saveEntry(personal.diaryId, draft.entryId, 'Fictional fixture: I waited at Blue Door.', 0, 0);
  await repository.createDraft(personal.diaryId, '2026-12-29');
  const fixture = (await repository.getLibrarySnapshot(sample.diaryId)).takes[0];
  await db.takes.bulkAdd([
    { ...fixture, diaryId: personal.diaryId, entryId: entry.entryId, sourceRevision: entry.revision, takeId: 'current-fixture' },
    { ...fixture, diaryId: personal.diaryId, entryId: entry.entryId, sourceRevision: 0, takeId: 'stale-fixture', style: fixture.style === 'fantasy' ? 'comedy' : 'fantasy' },
  ]);
  const library = await repository.getLibrarySnapshot(personal.diaryId);
  expect(library.entries.map(item => item.entryId)).toEqual([entry.entryId]);
  expect(library.takes.map(item => item.takeId)).toEqual(['current-fixture']);
  expect(library.chapters).toEqual([]);
  expect((await repository.getLibrarySnapshot(sample.diaryId)).chapters).toHaveLength(2);
});
it('keeps locale changes separate from prose, book revisions and other workspaces, and rejects late writes', async () => {
  const personal = await repository.openWorkspace('mock', 'personal');
  const sample = await repository.openWorkspace('mock', 'sample');
  const before = { entries: await db.entries.toArray(), takes: await db.takes.toArray(), chapters: await db.chapters.toArray() };
  expect(await repository.setPreferences(personal.diaryId, { interfaceLanguage: 'hi' })).toMatchObject({ interfaceLanguage: 'hi', bookRevision: personal.bookRevision });
  expect(await repository.getDiary(sample.diaryId)).toEqual(sample);
  expect({ entries: await db.entries.toArray(), takes: await db.takes.toArray(), chapters: await db.chapters.toArray() }).toEqual(before);
  await expect(repository.setPreferences(personal.diaryId, { interfaceLanguage: 'xx' as 'hi' })).rejects.toMatchObject({ code: 'CONFLICT' });
  await repository.resetWorkspace('mock', 'personal', personal.diaryId);
  await expect(repository.setPreferences(personal.diaryId, { interfaceLanguage: 'hi' })).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
  await expect(repository.getLibrarySnapshot(personal.diaryId)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
});
it('changes only future world context, preserving accepted chapters and rejecting stale revisions', async () => {
  const sample = await repository.openWorkspace('mock', 'sample');
  const personal = await repository.openWorkspace('mock', 'personal');
  const before = await repository.getBookSnapshot(sample.diaryId);
  const next = await repository.setWorldSetting(sample.diaryId, 'A fictional city of quiet rivers.', sample.bookRevision);
  expect(next.bookRevision).toBe(sample.bookRevision + 1);
  expect((await repository.getBookSnapshot(sample.diaryId)).chapters).toEqual(before.chapters);
  expect(await repository.getDiary(personal.diaryId)).toEqual(personal);
  await expect(repository.setWorldSetting(sample.diaryId, 'Another world', sample.bookRevision)).rejects.toMatchObject({ code: 'CONFLICT' });
  await expect(repository.setWorldSetting(sample.diaryId, '🌿'.repeat(501), next.bookRevision)).rejects.toMatchObject({ code: 'INVALID_SETTING' });
  expect((await repository.getDiary(sample.diaryId))?.setting).toBe(next.setting);
});
