import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiaryDatabase, DiaryRepository, proposeMemory } from './index';
import type { AudioClip, Entry, Take } from './models';
import type { StoryResponse } from '../../../contracts/api';
let db: DiaryDatabase; let repository: DiaryRepository; const connections: DiaryDatabase[] = [];
beforeEach(() => { db = new DiaryDatabase(`p5-book-${crypto.randomUUID()}`); repository = new DiaryRepository(db); connections.push(db); });
afterEach(async () => { vi.restoreAllMocks(); for (const connection of connections.splice(0)) connection.close(); await db.delete(); });
const fantasy: StoryResponse = { title: 'The Blue Door', scene: 'The Architect chose the Blue Door.', cues: [{ sentence: 0, emotion: 'whisper', soundAfter: null }], proposal: { bookTitle: 'The City of Doors', alias: 'The Architect', detail: { kind: 'place', name: 'Blue Door', fact: 'It opens at dusk.' }, recap: 'The Blue Door was chosen.', thread: 'Who waits?' } };
async function source(text = 'A fictional choice.', date = '2026-12-25') {
  const diary = await repository.openWorkspace('mock', 'personal'); await repository.completeSetup(diary.diaryId, 'A floating city.');
  const draft = await repository.createDraft(diary.diaryId, date);
  const entry = await repository.saveEntry(diary.diaryId, draft.entryId, text, 0, 0); return { diary, entry };
}
async function preview(entry: Entry, story = fantasy, style: 'fantasy' | 'comedy' = 'fantasy') {
  const snapshot = await repository.getStorySnapshot(entry.diaryId, entry.entryId, style);
  return repository.commitTake(snapshot.guard, entry.originalText!, 'en-IN', { story, provider: 'fixture', model: 'fixture-v1', operationId: 'fictional-operation' }, undefined, style === 'fantasy' ? { setting: snapshot.diary.setting! } : undefined);
}
async function accept(take: Take) {
  const snapshot = await repository.getAcceptanceSnapshot(take.diaryId, take.takeId);
  return repository.acceptChapter(snapshot.guard, proposeMemory(snapshot.take, snapshot.memory));
}
function clip(take: Take, suffix: string): AudioClip {
  return { cacheKey: `${take.takeId}-${suffix}`, diaryId: take.diaryId, takeId: take.takeId, text: take.scene, language: 'en-IN', voiceId: suffix, model: 'fixture-v1', provider: 'fixture', format: 'wav', delivery: 'plain', rulesVersion: 1, partIndex: 0, finalScript: take.scene, blob: new Blob(['fictional'], { type: 'audio/wav' }), size: 9, lastPlayedAt: null };
}
describe('reviewed named-detail replacement guard', () => {
  it('preserves the prior take and all derivatives when a required fact is missing', async () => {
    const { diary, entry } = await source('I chose the Blue Door.');
    const previous = await preview(entry); await db.audio.add(clip(previous, 'fictional-voice'));
    const before = { entries: await db.entries.toArray(), takes: await db.takes.toArray(), audio: await db.audio.toArray() };
    const current = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    const context = { setting: current.diary.setting!, requiredDetail: { kind: 'place' as const, name: 'Blue Door' } };
    await expect(repository.commitTake(current.guard, entry.originalText!, 'en-IN', {
      story: { ...fantasy, proposal: { ...fantasy.proposal!, detail: null } }, provider: 'fixture', model: 'fixture-v1', operationId: 'fictional-missing-detail',
    }, undefined, context)).rejects.toMatchObject({ response: { code: 'STORY_REQUIREMENT_UNMET' } });
    expect(await db.entries.toArray()).toEqual(before.entries); expect(await db.takes.toArray()).toEqual(before.takes); expect(await db.audio.toArray()).toEqual(before.audio);
    expect(await db.chapters.count()).toBe(0);
  });
  it('saves a matching proposal separately from its explicit local chapter confirmation', async () => {
    const { diary, entry } = await source('I chose the Blue Door.');
    const current = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    const context = { setting: current.diary.setting!, requiredDetail: { kind: 'place' as const, name: 'Blue Door' } };
    const take = await repository.commitTake(current.guard, entry.originalText!, 'en-IN', { story: fantasy, provider: 'fixture', model: 'fixture-v1', operationId: 'fictional-required-detail' }, undefined, context);
    expect(take.reviewedContext).toEqual(context); expect(await db.chapters.count()).toBe(0);
    db.close(); await db.open();
    const reopened = (await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy')).takes[0];
    expect(reopened.proposal?.detail).toEqual(fantasy.proposal!.detail);
    await accept(reopened);
    expect((await repository.getBookSnapshot(diary.diaryId)).memory?.facts[0]).toMatchObject(fantasy.proposal!.detail!);
    expect(await db.chapters.count()).toBe(1);
  });
});
describe('atomic fantasy acceptance', () => {
  it('accepts once across real competing Dexie connections and survives reload', async () => {
    const { diary, entry } = await source(); const take = await preview(entry);
    const secondDb = new DiaryDatabase(db.name); connections.push(secondDb); const second = new DiaryRepository(secondDb);
    const a = await repository.getAcceptanceSnapshot(diary.diaryId, take.takeId); const b = await second.getAcceptanceSnapshot(diary.diaryId, take.takeId);
    const chapters = await Promise.all([repository.acceptChapter(a.guard, proposeMemory(a.take, a.memory)), second.acceptChapter(b.guard, proposeMemory(b.take, b.memory))]);
    expect(chapters[0]).toEqual(chapters[1]);
    const book = await second.getBookSnapshot(diary.diaryId);
    expect(book.chapters).toHaveLength(1); expect(book.diary.bookRevision).toBe(1); expect(book.memory?.facts[0]).toMatchObject({ name: 'Blue Door' });
    expect(book.memory?.facts[0].id).not.toBe('preview-new-detail');
    expect(await repository.acceptChapter(a.guard, proposeMemory(a.take, a.memory))).toEqual(chapters[0]);
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('A fictional choice.');
  });
  it('lets exactly one different-source preview append from the same book revision', async () => {
    const first = await source(); const second = await source('A second fictional choice.');
    const a = await repository.getAcceptanceSnapshot(first.diary.diaryId, (await preview(first.entry)).takeId);
    const b = await repository.getAcceptanceSnapshot(first.diary.diaryId, (await preview(second.entry)).takeId);
    const otherDb = new DiaryDatabase(db.name); connections.push(otherDb); const other = new DiaryRepository(otherDb);
    const outcomes = await Promise.allSettled([repository.acceptChapter(a.guard, proposeMemory(a.take, a.memory)), other.acceptChapter(b.guard, proposeMemory(b.take, b.memory))]);
    expect(outcomes.filter(value => value.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes.find(value => value.status === 'rejected')).toMatchObject({ reason: { code: 'CONFLICT' } });
    expect(await db.chapters.count()).toBe(1);
  });
  it('acceptance wins pending regeneration without replacing accepted prose', async () => {
    const { diary, entry } = await source(); const take = await preview(entry); const pending = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy');
    await accept(take);
    await expect(repository.commitTake(pending.guard, 'A replacement.', 'en-IN', { story: { ...fantasy, scene: 'A red tower appeared.' }, provider: 'fixture', model: 'fixture-v1', operationId: 'late' })).rejects.toMatchObject({ code: 'CONFLICT' });
    expect((await repository.getBookSnapshot(diary.diaryId)).chapters[0].take.scene).toBe('The Architect chose the Blue Door.');
  });
  it('regeneration wins before acceptance and rejects the old take guard', async () => {
    const { diary, entry } = await source(); const old = await preview(entry); const acceptance = await repository.getAcceptanceSnapshot(diary.diaryId, old.takeId);
    await preview(entry, { ...fantasy, scene: 'The replacement waited.' });
    await expect(repository.acceptChapter(acceptance.guard, proposeMemory(old, null))).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(await db.chapters.count()).toBe(0);
  });
  it('rejects comedy, staged source changes, reset and aborted acceptance', async () => {
    const { diary, entry } = await source(); const take = await preview(entry); const before = await repository.getAcceptanceSnapshot(diary.diaryId, take.takeId);
    const controller = new AbortController(); controller.abort();
    await expect(repository.acceptChapter(before.guard, proposeMemory(take, null), controller.signal)).rejects.toMatchObject({ code: 'CONFLICT' });
    const comedy = await preview(entry, { title: 'Committee', scene: 'They formed a committee.', proposal: null }, 'comedy');
    await expect(accept(comedy)).rejects.toMatchObject({ code: 'CONFLICT' });
    await repository.writeDraft(diary.diaryId, entry.entryId, 'A staged change.', entry.revision, entry.draftRevision);
    await expect(repository.acceptChapter(before.guard, proposeMemory(take, null))).rejects.toMatchObject({ code: 'CONFLICT' });
    await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    await expect(repository.acceptChapter(before.guard, proposeMemory(take, null))).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
    expect(await db.chapters.count()).toBe(0);
  });
  it('rolls back chapter insertion when the head write fails', async () => {
    const { diary, entry } = await source(); const take = await preview(entry); const snapshot = await repository.getAcceptanceSnapshot(diary.diaryId, take.takeId);
    vi.spyOn(db.diaries, 'put').mockRejectedValueOnce(new DOMException('Fictional quota', 'QuotaExceededError'));
    await expect(repository.acceptChapter(snapshot.guard, proposeMemory(take, null))).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
    expect(await db.chapters.count()).toBe(0); expect((await repository.getDiary(diary.diaryId))?.bookRevision).toBe(0);
    expect((await repository.listTakes(diary.diaryId, entry.entryId))[0].takeId).toBe(take.takeId);
  });
  it('carries only approved memory across a rejected preview and a calendar gap', async () => {
    const first = await source(); await accept(await preview(first.entry));
    const rejected = await source('A fictional red tower.', '2026-12-26');
    await preview(rejected.entry, { ...fantasy, proposal: { ...fantasy.proposal!, detail: { kind: 'place', name: 'Red Tower', fact: 'It is tall.' }, recap: 'A red tower rose.' } });
    const later = await source('A listener arrived.', '2026-12-29');
    const snapshot = await repository.getStorySnapshot(first.diary.diaryId, later.entry.entryId, 'fantasy');
    expect(snapshot.memory?.facts.map(fact => fact.name)).toEqual(['Blue Door']); expect(snapshot.memory?.recap).toBe('The Blue Door was chosen.');
    await accept(await preview(later.entry, { ...fantasy, proposal: { ...fantasy.proposal!, detail: null, recap: 'Someone listened.' } }));
    expect((await repository.getBookSnapshot(first.diary.diaryId)).chapters.map(item => item.chapter.number)).toEqual([1, 2]);
  });
});

describe('confirmed correction and stale derivative rejection', () => {
  async function twoChapters() {
    const first = await source(); const firstTake = await preview(first.entry); await accept(firstTake);
    const second = await source('A second fictional day.', '2026-12-26'); const secondTake = await preview(second.entry); await accept(secondTake);
    const comedy = await preview(second.entry, { title: 'Committee', scene: 'They formed a committee.', proposal: null }, 'comedy');
    return { ...first, firstTake, second: second.entry, secondTake, comedy };
  }
  it('stages and cancels accepted edits without changing the book or original', async () => {
    const { diary, entry } = await twoChapters();
    const edited = await repository.writeDraft(diary.diaryId, entry.entryId, 'An unsaved correction.', entry.revision, entry.draftRevision);
    expect((await repository.getBookSnapshot(diary.diaryId)).chapters).toHaveLength(2); expect(edited.originalText).toBe('A fictional choice.');
    await repository.discardEdit(diary.diaryId, entry.entryId, edited.revision, edited.draftRevision);
    expect((await repository.getBookSnapshot(diary.diaryId)).diary.bookRevision).toBe(2);
  });
  it('removes the exact suffix and dependent previews but preserves later originals and comedy', async () => {
    const { diary, entry, firstTake, second, secondTake, comedy } = await twoChapters();
    const later = await source('A pending fictional day.', '2026-12-29'); const dependent = await preview(later.entry);
    const pendingAudio = (await repository.getTakeSnapshot(diary.diaryId, dependent.takeId)).guard;
    const pendingTranslation = (await repository.getTakeSnapshot(diary.diaryId, secondTake.takeId)).guard;
    await db.audio.bulkAdd([clip(firstTake, 'first'), clip(secondTake, 'voice-a'), clip(secondTake, 'voice-b'), clip(dependent, 'directed'), clip(comedy, 'comedy')]);
    const edited = await repository.writeDraft(diary.diaryId, entry.entryId, 'A corrected choice.', entry.revision, entry.draftRevision);
    const impact = await repository.previewCorrection(diary.diaryId, entry.entryId, edited.revision, edited.draftRevision);
    expect(impact).toMatchObject({ firstRemovedNumber: 1, count: 2, bookRevision: 2 });
    await repository.saveEntry(diary.diaryId, entry.entryId, 'A corrected choice.', edited.revision, edited.draftRevision, impact);
    const book = await repository.getBookSnapshot(diary.diaryId);
    expect(book.chapters).toHaveLength(0); expect(book.memory).toBeNull(); expect(book.diary.bookRevision).toBe(3); expect(book.diary.setting).toBe('A floating city.');
    expect((await repository.getEntry(diary.diaryId, second.entryId))?.originalText).toBe('A second fictional day.');
    expect((await repository.getEntry(diary.diaryId, later.entry.entryId))?.originalText).toBe('A pending fictional day.');
    expect((await db.takes.toArray()).map(value => value.takeId)).toEqual([comedy.takeId]); expect((await db.audio.toArray()).map(value => value.takeId)).toEqual([comedy.takeId]);
    await expect(repository.saveAudio(pendingAudio, clip(dependent, 'late'))).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(repository.saveTranslation(pendingTranslation, { text: 'काल्पनिक।', language: 'hi-IN', provider: 'fixture', model: 'fixture-v1' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
  it('restores prior memory and rejects a stale correction after another chapter appends', async () => {
    const { diary, second } = await twoChapters(); const old = await repository.previewCorrection(diary.diaryId, second.entryId, second.revision, second.draftRevision);
    const third = await source('A third day.', '2026-12-27'); await accept(await preview(third.entry));
    await expect(repository.deleteEntry(diary.diaryId, second.entryId, second.revision, second.draftRevision, old)).rejects.toMatchObject({ code: 'CONFLICT' });
    const current = await repository.previewCorrection(diary.diaryId, second.entryId, second.revision, second.draftRevision);
    await repository.deleteEntry(diary.diaryId, second.entryId, second.revision, second.draftRevision, current);
    const book = await repository.getBookSnapshot(diary.diaryId);
    expect(book.chapters).toHaveLength(1); expect(book.memory?.recap).toBe('The Blue Door was chosen.'); expect(book.diary.bookRevision).toBe(4);
    expect(await repository.getEntry(diary.diaryId, third.entry.entryId)).toBeDefined();
  });
  it('aborts every rollback deletion when the final original write fails', async () => {
    const { diary, entry, firstTake, secondTake } = await twoChapters(); await db.audio.bulkAdd([clip(firstTake, 'one'), clip(secondTake, 'two')]);
    const impact = await repository.previewCorrection(diary.diaryId, entry.entryId, entry.revision, entry.draftRevision);
    vi.spyOn(db.entries, 'put').mockRejectedValueOnce(new DOMException('Fictional quota', 'QuotaExceededError'));
    await expect(repository.saveEntry(diary.diaryId, entry.entryId, 'A correction.', entry.revision, entry.draftRevision, impact)).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
    expect(await db.chapters.count()).toBe(2); expect(await db.audio.count()).toBe(2); expect((await repository.getDiary(diary.diaryId))?.bookRevision).toBe(2);
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('A fictional choice.');
  });
  it('does not roll back for an unchanged accepted original', async () => {
    const { diary, entry } = await twoChapters(); const edited = await repository.writeDraft(diary.diaryId, entry.entryId, entry.originalText!, entry.revision, entry.draftRevision);
    await repository.saveEntry(diary.diaryId, entry.entryId, entry.originalText!, edited.revision, edited.draftRevision);
    expect((await repository.getBookSnapshot(diary.diaryId)).chapters).toHaveLength(2); expect((await repository.getEntry(diary.diaryId, entry.entryId))?.draftText).toBeNull();
  });
  it('retains the other workspace during reset and rejects deleted chapter acceptance', async () => {
    const { diary, entry } = await twoChapters(); const old = await repository.getAcceptanceSnapshot(diary.diaryId, (await repository.listTakes(diary.diaryId, entry.entryId))[0].takeId);
    const sample = await repository.openWorkspace('mock', 'sample'); const replacement = await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    expect(replacement.diaryId).not.toBe(diary.diaryId); expect(replacement.setupComplete).toBe(false); expect(await repository.getDiary(sample.diaryId)).toBeDefined();
    await expect(repository.acceptChapter(old.guard, proposeMemory(old.take, old.memory))).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
  });
});


it('requires the draft revision on deletion so a legacy caller cannot erase a competing edit', async () => {
  const { diary, entry } = await source();
  await repository.writeDraft(diary.diaryId, entry.entryId, 'A competing unsaved correction.', entry.revision, entry.draftRevision);
  await expect(repository.deleteEntry(diary.diaryId, entry.entryId, entry.revision)).rejects.toMatchObject({ code: 'CONFLICT' });
  expect((await repository.getEntry(diary.diaryId, entry.entryId))?.draftText).toBe('A competing unsaved correction.');
});

it('uses monotonic revision dependencies after an earlier rollback rather than chapter number', async () => {
  const first = await source(); const firstTake = await preview(first.entry); await accept(firstTake);
  const safeOld = await source('A preview based only on chapter one.'); const safeOldTake = await preview(safeOld.entry);
  const second = await source('The old chapter two.'); await accept(await preview(second.entry));
  const discarded = await source('A preview depending on old chapter two.'); const discardedTake = await preview(discarded.entry);
  let impact = await repository.previewCorrection(first.diary.diaryId, second.entry.entryId, second.entry.revision, second.entry.draftRevision);
  await repository.deleteEntry(first.diary.diaryId, second.entry.entryId, second.entry.revision, second.entry.draftRevision, impact);
  expect(await db.takes.get([first.diary.diaryId, discardedTake.takeId])).toBeUndefined();
  const safeNew = await source('A preview after rollback and before the replacement chapter.'); const safeNewTake = await preview(safeNew.entry);
  const replacement = await source('The replacement chapter two.'); await accept(await preview(replacement.entry));
  const dependent = await source('A preview depending on replacement chapter two.'); const dependentTake = await preview(dependent.entry);
  const pending = await source('A response still in flight.'); const pendingGuard = (await repository.getStorySnapshot(first.diary.diaryId, pending.entry.entryId, 'fantasy')).guard;
  impact = await repository.previewCorrection(first.diary.diaryId, replacement.entry.entryId, replacement.entry.revision, replacement.entry.draftRevision);
  await repository.deleteEntry(first.diary.diaryId, replacement.entry.entryId, replacement.entry.revision, replacement.entry.draftRevision, impact);
  expect(await db.takes.get([first.diary.diaryId, dependentTake.takeId])).toBeUndefined();
  expect(await db.takes.get([first.diary.diaryId, safeOldTake.takeId])).toBeDefined();
  expect(await db.takes.get([first.diary.diaryId, safeNewTake.takeId])).toBeDefined();
  expect((await repository.getDiary(first.diary.diaryId))?.bookRevision).toBe(5);
  await expect(repository.commitTake(pendingGuard, 'A late scene.', 'en-IN', { story: fantasy, provider: 'fixture', model: 'fixture-v1', operationId: 'late' })).rejects.toMatchObject({ code: 'CONFLICT' });
});

it('persists an independent reviewed fantasy context and keeps comedy free of it', async () => {
  const { diary, entry } = await source(); const guard = (await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'fantasy')).guard;
  const context = { setting: 'A visible fictional city.', nameHint: 'The Keeper' };
  const take = await repository.commitTake(guard, 'A reviewed excerpt.', 'en-IN', { story: fantasy, provider: 'fixture', model: 'fixture-v1', operationId: 'fictional' }, undefined, context);
  context.setting = 'A later local edit.';
  expect((await repository.getAcceptanceSnapshot(diary.diaryId, take.takeId)).take.reviewedContext).toEqual({ setting: 'A visible fictional city.', nameHint: 'The Keeper' });
  const comedy = await preview(entry, { title: 'Committee', scene: 'They formed a committee.', proposal: null }, 'comedy');
  expect(comedy.reviewedContext).toBeUndefined();
  const chapter = await accept(take); expect(JSON.stringify(chapter.memory)).not.toContain('whisper');
});

it('keeps legacy previews without reviewed context readable for explicit memory review', async () => {
  const { diary, entry } = await source(); const take = await preview(entry);
  await db.takes.update([diary.diaryId, take.takeId], { reviewedContext: undefined });
  const snapshot = await repository.getAcceptanceSnapshot(diary.diaryId, take.takeId);
  expect(snapshot.take.scene).toBe('The Architect chose the Blue Door.'); expect(snapshot.take.reviewedContext).toBeUndefined();
  expect((await repository.acceptChapter(snapshot.guard, proposeMemory(snapshot.take, snapshot.memory))).number).toBe(1);
});
