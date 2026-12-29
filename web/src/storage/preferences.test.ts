import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DiaryDatabase } from './database';
import { DiaryRepository } from './repository';
let db: DiaryDatabase; let repository: DiaryRepository;
beforeEach(() => { db = new DiaryDatabase(`journal-preferences-${crypto.randomUUID()}`); repository = new DiaryRepository(db); });
afterEach(async () => { db.close(); await Dexie.delete(db.name); });

it('saves recording and illustration preferences without rewriting originals, chapters or the other workspace', async () => {
  const personal = await repository.openWorkspace('sarvam', 'personal'); const sample = await repository.openWorkspace('sarvam', 'sample');
  await repository.completeSetup(personal.diaryId, 'A fictional city of lanterns.');
  const draft = await repository.createDraft(personal.diaryId, '2026-12-28');
  await repository.saveEntry(personal.diaryId, draft.entryId, 'Fictional fixture: I waited at Blue Door.', draft.revision, draft.draftRevision);
  const before = { entries: await db.entries.toArray(), takes: await db.takes.toArray(), chapters: await db.chapters.toArray(), sample: await repository.getDiary(sample.diaryId) };
  await repository.setPreferences(personal.diaryId, { recordingPreferences: { languageCode: 'ta-IN', mode: 'transcribe', autoTranscribe: true }, bookArtwork: 'kites' });
  expect(await repository.getDiary(personal.diaryId)).toMatchObject({ recordingPreferences: { languageCode: 'ta-IN', mode: 'transcribe', autoTranscribe: true }, bookArtwork: 'kites', bookRevision: 0 });
  expect({ entries: await db.entries.toArray(), takes: await db.takes.toArray(), chapters: await db.chapters.toArray(), sample: await repository.getDiary(sample.diaryId) }).toEqual(before);
});
it('rejects late preference writes to a reset workspace and cannot recreate its ID', async () => {
  const old = await repository.openWorkspace('sarvam', 'personal'); const sample = await repository.openWorkspace('sarvam', 'sample');
  const next = await repository.resetWorkspace('sarvam', 'personal', old.diaryId);
  await expect(repository.setPreferences(old.diaryId, { bookArtwork: 'kites' })).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
  expect(await repository.getDiary(old.diaryId)).toBeUndefined(); expect(await repository.getDiary(next.diaryId)).toMatchObject({ setupComplete: false }); expect(await repository.getDiary(sample.diaryId)).toEqual(sample);
});
it('storage failure preserves the other workspace and invalid preference values make no write', async () => {
  const personal = await repository.openWorkspace('sarvam', 'personal'); const sample = await repository.openWorkspace('sarvam', 'sample');
  const put = vi.spyOn(db.diaries, 'put').mockRejectedValueOnce(new Error('fictional storage failure'));
  await expect(repository.setPreferences(personal.diaryId, { bookArtwork: 'quiet' })).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' }); put.mockRestore();
  await expect(repository.setPreferences(personal.diaryId, { recordingPreferences: { languageCode: 'fr-FR' as 'ta-IN', mode: 'codemix', autoTranscribe: true } })).rejects.toMatchObject({ code: 'CONFLICT' });
  expect(await repository.getDiary(personal.diaryId)).toEqual(personal); expect(await repository.getDiary(sample.diaryId)).toEqual(sample);
});
