import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiaryDatabase, DiaryRepository } from './index';
import type { StoryResponse } from '../../../contracts/api';
let db: DiaryDatabase; let repository: DiaryRepository;
beforeEach(() => { db = new DiaryDatabase(`p2-takes-${crypto.randomUUID()}`); repository = new DiaryRepository(db); });
afterEach(() => db.delete());
const story: StoryResponse = { title: 'The Lamp', scene: 'The traveller lit a lamp.', proposal: { bookTitle: 'The Road', alias: 'The Traveller', detail: null, recap: 'A lamp was lit.', thread: null } };
async function source() { const diary = await repository.openWorkspace('mock', 'personal'); await repository.completeSetup(diary.diaryId, ''); const draft = await repository.createDraft(diary.diaryId, '2026-12-25'); const entry = await repository.saveEntry(diary.diaryId, draft.entryId, 'A fictional light.', 0, 0); return { diary, entry }; }
const result = { story, provider: 'fixture', model: 'fixture-v1', operationId: 'fictional-op' };
describe('atomic story replacement', () => {
  it('keeps one current take per style and rejects competing late replacements', async () => {
    const { diary, entry } = await source();
    const snapshot = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    const first = await repository.commitTake(snapshot.guard, 'A fictional light.', 'en-IN', result);
    await expect(repository.commitTake(snapshot.guard, 'A stale light.', 'en-IN', result)).rejects.toMatchObject({ code: 'CONFLICT' });
    const replacement = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    const next = await repository.commitTake(replacement.guard, 'The reviewed light.', 'hi-IN', result);
    expect(next.takeId).not.toBe(first.takeId);
    expect((await repository.listTakes(diary.diaryId, entry.entryId)).map(take => take.reviewedExcerpt)).toEqual(['The reviewed light.']);
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('A fictional light.');
  });
  it('rejects responses after deletion, reset, staged edits, or fantasy book changes', async () => {
    const { diary, entry } = await source();
    const beforeEdit = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    await repository.writeDraft(diary.diaryId, entry.entryId, 'A staged edit.', entry.revision, entry.draftRevision);
    await expect(repository.commitTake(beforeEdit.guard, 'A light.', 'en-IN', result)).rejects.toMatchObject({ code: 'CONFLICT' });
    const beforeBook = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    await db.diaries.update(diary.diaryId, { bookRevision: 1 });
    await expect(repository.commitTake(beforeBook.guard, 'A light.', 'en-IN', result)).rejects.toMatchObject({ code: 'CONFLICT' });
    const beforeDelete = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'comedy');
    await repository.deleteEntry(diary.diaryId, entry.entryId, entry.revision, (await repository.getEntry(diary.diaryId, entry.entryId))!.draftRevision);
    await expect(repository.commitTake(beforeDelete.guard, 'A light.', 'en-IN', { ...result, story: { ...story, proposal: null } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    await expect(repository.commitTake(beforeDelete.guard, 'A light.', 'en-IN', result)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
    expect(await db.takes.count()).toBe(0);
  });
  it('never replaces accepted prose', async () => {
    const { diary, entry } = await source();
    const snapshot = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    const take = await repository.commitTake(snapshot.guard, 'A light.', 'en-IN', result);
    const pending = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    await db.chapters.add({ diaryId: diary.diaryId, number: 1, entryId: entry.entryId, takeId: take.takeId, acceptedAt: '2026-12-25T00:00:00Z', memory: { bookTitle: 'The Road', alias: 'The Traveller', facts: [], recap: 'A lamp was lit.', thread: null } });
    await expect(repository.commitTake(pending.guard, 'A replacement.', 'en-IN', result)).rejects.toMatchObject({ code: 'CHAPTER_LOCKED' });
    expect((await repository.listTakes(diary.diaryId, entry.entryId))[0].takeId).toBe(take.takeId);
  });
});

describe('replacement derivative ownership', () => {
  it('removes old translation and its audio while preserving the other style and its replay', async () => {
    const { diary, entry } = await source();
    const first = await repository.commitTake((await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy')).guard, 'A light.', 'en-IN', result);
    const comedy = await repository.commitTake((await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'comedy')).guard, 'A light.', 'en-IN', { ...result, story: { title: 'The Committee', scene: 'They appointed a committee.', proposal: null } });
    await db.takes.update([diary.diaryId, first.takeId], { translation: { text: 'एक दीपक।', language: 'hi-IN' } });
    const clip = { diaryId: diary.diaryId, text: 'A clip.', language: 'en-IN' as const, voiceId: 'fixture', model: 'fixture', provider: 'fixture', format: 'wav', delivery: 'plain' as const, rulesVersion: 1, partIndex: 0, finalScript: 'A clip.', blob: new Blob(['fictional']), size: 9, lastPlayedAt: null };
    await db.audio.bulkAdd([{ ...clip, cacheKey: 'fantasy-clip', takeId: first.takeId }, { ...clip, cacheKey: 'comedy-clip', takeId: comedy.takeId }]);
    const next = await repository.commitTake((await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy')).guard, 'A new light.', 'en-IN', result);
    expect(next.translation).toBeNull(); expect(await db.takes.get([diary.diaryId, first.takeId])).toBeUndefined();
    expect((await db.audio.toArray()).map(item => item.cacheKey)).toEqual(['comedy-clip']);
    expect(await db.takes.get([diary.diaryId, comedy.takeId])).toMatchObject({ scene: 'They appointed a committee.' });
  });
});

describe('cancelled story commits', () => {
  it('does not write a take after the action was cancelled', async () => {
    const { diary, entry } = await source(); const snapshot = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    const controller = new AbortController(); controller.abort();
    await expect(repository.commitTake(snapshot.guard, 'A light.', 'en-IN', result, controller.signal)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(await db.takes.count()).toBe(0);
  });
});


describe('cancellation until transaction completion', () => {
  it('aborts all replacement writes when cancellation arrives after the final repository check', async () => {
    const { diary, entry } = await source(); const guard = (await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy')).guard;
    const controller = new AbortController();
    const originalTransaction = db.transaction.bind(db);
    vi.spyOn(db, 'transaction').mockImplementation(((mode: unknown, tables: unknown, callback: (...args: unknown[]) => Promise<unknown>) => originalTransaction(mode as never, tables as never, async (...args: unknown[]) => { const value = await callback(...args); controller.abort(); return value; })) as typeof db.transaction);
    await expect(repository.commitTake(guard, 'A light.', 'en-IN', result, controller.signal)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(await db.takes.count()).toBe(0);
  });
});
