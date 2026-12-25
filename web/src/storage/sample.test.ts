import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { DiaryDatabase } from './database';
import { DiaryRepository } from './repository';
import sample from '../../../fixtures/public-sample.json';

let db: DiaryDatabase;
let repository: DiaryRepository;
beforeEach(() => { db = new DiaryDatabase(`p6-sample-${crypto.randomUUID()}`); repository = new DiaryRepository(db); });
afterEach(async () => { db.close(); await Dexie.delete(db.name); });

it('prepares two accepted chapters, paired languages and standalone comedy in each isolated sample', async () => {
  const personal = await repository.openWorkspace('mock', 'personal');
  const diary = await repository.openWorkspace('mock', 'sample');
  const book = await repository.getBookSnapshot(diary.diaryId);
  expect(book.chapters.map(row => [row.chapter.number, row.take.scene])).toEqual(sample.chapters.map((row, index) => [index + 1, row.scene]));
  expect(book.memory).toMatchObject({ bookTitle: sample.bookTitle, alias: sample.alias, recap: sample.chapters[1].recap });
  expect(book.chapters[0].chapter.memory.recap).toBe(sample.chapters[0].recap);
  expect(book.diary).toMatchObject({ latestChapterNumber: 2, bookRevision: 2, sampleVersion: sample.version });
  for (const row of book.chapters) {
    const takes = await repository.listTakes(diary.diaryId, row.take.entryId);
    expect(takes.map(take => take.style).sort()).toEqual(['comedy', 'fantasy']);
    expect(takes.every(take => take.translation?.language === 'hi-IN' && take.provider === 'fixture')).toBe(true);
  }
  expect(await repository.listEntries(personal.diaryId)).toEqual([]);
  expect((await repository.getBookSnapshot(personal.diaryId)).chapters).toEqual([]);
  expect((await repository.openWorkspace('sarvam', 'sample')).diaryId).not.toBe(diary.diaryId);
});

it('keeps an existing sample copy intact until an explicit reset rotates and rebuilds it', async () => {
  const diary = await repository.openWorkspace('mock', 'sample');
  const entry = (await repository.listEntries(diary.diaryId))[0];
  const impact = await repository.previewCorrection(diary.diaryId, entry.entryId, entry.revision, entry.draftRevision);
  await repository.saveEntry(diary.diaryId, entry.entryId, 'A fictional sample edit.', entry.revision, entry.draftRevision, impact);
  expect((await repository.openWorkspace('mock', 'sample')).diaryId).toBe(diary.diaryId);
  expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('A fictional sample edit.');
  const replacement = await repository.resetWorkspace('mock', 'sample', diary.diaryId);
  expect(replacement.diaryId).not.toBe(diary.diaryId);
  expect((await repository.getBookSnapshot(replacement.diaryId)).chapters).toHaveLength(2);
  await expect(repository.getBookSnapshot(diary.diaryId)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
});

it('aborts a failed chapter seed without losing the existing sample or the other workspace', async () => {
  const personal = await repository.openWorkspace('local', 'personal');
  const sampleDiary = await repository.openWorkspace('local', 'sample');
  const before = await repository.getBookSnapshot(sampleDiary.diaryId);
  db.chapters.hook('creating', () => { throw new DOMException('FICTIONAL_QUOTA', 'QuotaExceededError'); });
  await expect(repository.resetWorkspace('local', 'sample', sampleDiary.diaryId)).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
  expect(await repository.getBookSnapshot(sampleDiary.diaryId)).toEqual(before);
  expect(await repository.getDiary(personal.diaryId)).toEqual(personal);
});

it('does not overwrite an older sample or fabricate chapters while opening it', async () => {
  const diary = await repository.openWorkspace('mock', 'sample');
  await db.transaction('rw', db.tables, async () => {
    await db.chapters.where('diaryId').equals(diary.diaryId).delete();
    await db.takes.where('diaryId').equals(diary.diaryId).delete();
    await db.diaries.update(diary.diaryId, { latestChapterNumber: 0, bookRevision: 0, sampleVersion: undefined });
  });
  expect((await repository.openWorkspace('mock', 'sample')).diaryId).toBe(diary.diaryId);
  expect((await repository.getBookSnapshot(diary.diaryId)).chapters).toEqual([]);
});
