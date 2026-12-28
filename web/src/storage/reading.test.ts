import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiaryDatabase, DiaryRepository, audioCacheKey } from './index';
import type { AudioClip, AudioIdentity, TakeGuard } from './index';

let db: DiaryDatabase; let repository: DiaryRepository;
beforeEach(() => { db = new DiaryDatabase(`p3-reading-${crypto.randomUUID()}`); repository = new DiaryRepository(db); });
afterEach(() => { vi.restoreAllMocks(); return db.delete(); });
async function source() {
  const diary = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(diary.diaryId, '');
  const draft = await repository.createDraft(diary.diaryId, '2026-12-25');
  const entry = await repository.saveEntry(diary.diaryId, draft.entryId, 'The fictional lamp stayed lit.', 0, 0);
  const snapshot = await repository.getStorySnapshot(diary.diaryId, entry.entryId, 'comedy');
  const take = await repository.commitTake(snapshot.guard, 'The lamp stayed lit.', 'en-IN', { story: { title: 'The Lamp', scene: 'The traveller did not send the proposal.', proposal: null, cues: [] }, provider: 'fixture', model: 'fixture-v1', operationId: 'fictional-op' });
  return { diary, entry, take };
}
const translation = { text: 'यात्री ने प्रस्ताव नहीं भेजा।', language: 'hi-IN' as const, provider: 'fixture', model: 'fixture-v1' };

describe('take-owned translations and preferences', () => {
  it('rejects unusable translated titles without replacing the saved pair', async () => {
    const { diary, take } = await source(); const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.saveTranslation(guard, { ...translation, title: 'दीपक' });
    const next = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    for (const title of [' ', 'क'.repeat(241)]) await expect(repository.saveTranslation(next.guard, { ...translation, title })).rejects.toMatchObject({ code: 'CONFLICT' });
    expect((await repository.getTakeSnapshot(diary.diaryId, take.takeId)).take.translation?.title).toBe('दीपक');
  });
  it('edits the translated title locally while preserving its provider title and the original take', async () => {
    const { diary, take } = await source(); const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.saveTranslation(guard, { ...translation, title: 'दीपक' });
    const next = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const updated = await repository.correctTranslation(next.guard, translation.text, undefined, 'शांत दीपक');
    expect(updated.translation).toMatchObject({ title: 'शांत दीपक', providerTitle: 'दीपक', editedLocally: true });
    expect(updated.title).toBe('The Lamp'); expect(updated.scene).toBe(take.scene);
  });
  it('corrects Hindi locally, retains provider words across edits and invalidates only Hindi audio', async () => {
    const { diary, entry, take } = await source();
    const start = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.saveTranslation(start.guard, translation);
    const before = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const originalAudio = await clipFor(before.guard); await repository.saveAudio(before.guard, originalAudio);
    const hindiAudio = await clipFor(before.guard, { language: 'hi-IN', text: translation.text, finalScript: translation.text });
    await repository.saveAudio(before.guard, hindiAudio);
    const corrected = await repository.correctTranslation(before.guard, 'यात्री ने वह प्रस्ताव नहीं भेजा।');
    expect(corrected.translation).toEqual({ ...translation, text: 'यात्री ने वह प्रस्ताव नहीं भेजा।', providerText: translation.text, editedLocally: true });
    const next = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const again = await repository.correctTranslation(next.guard, 'यात्री ने वह प्रस्ताव अब भी नहीं भेजा।');
    expect(again.translation?.providerText).toBe(translation.text);
    expect(again.scene).toBe(take.scene); expect(again.title).toBe(take.title);
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('The fictional lamp stayed lit.');
    expect(await db.chapters.count()).toBe(0);
    expect((await repository.listAudio(diary.diaryId, take.takeId)).map(clip => clip.cacheKey)).toEqual([originalAudio.cacheKey]);
    await expect(repository.saveAudio(before.guard, hindiAudio)).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('never rebases a local correction over a changed translation, draft or removed workspace', async () => {
    const { diary, entry, take } = await source();
    const start = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.saveTranslation(start.guard, translation);
    const before = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    await repository.correctTranslation(before.guard, 'यात्री ने वह प्रस्ताव नहीं भेजा।');
    await expect(repository.correctTranslation(before.guard, 'A stale correction.')).rejects.toMatchObject({ code: 'CONFLICT' });
    const latest = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const controller = new AbortController(); controller.abort();
    await expect(repository.correctTranslation(latest.guard, 'A cancelled correction.', controller.signal)).rejects.toMatchObject({ code: 'CONFLICT' });
    await repository.writeDraft(diary.diaryId, entry.entryId, 'An unfinished edit.', entry.revision, entry.draftRevision);
    await expect(repository.correctTranslation(latest.guard, 'A stale correction.')).rejects.toMatchObject({ code: 'CONFLICT' });
    await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    await expect(repository.correctTranslation(latest.guard, 'A removed correction.')).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
    expect(await db.takes.count()).toBe(0);
  });

  it('saves translation provenance without changing accepted prose, original or chapter count', async () => {
    const { diary, entry, take } = await source();
    await db.chapters.add({ diaryId: diary.diaryId, entryId: entry.entryId, takeId: take.takeId, number: 1, acceptedAt: '2026-12-25T00:00:00Z', memory: { bookTitle: 'Fictional book', alias: 'Traveller', facts: [], recap: 'A lamp stayed lit.', thread: null } });
    const snapshot = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const result = await repository.saveTranslation(snapshot.guard, translation);
    expect(result.translation).toEqual(translation);
    expect(result.scene).toBe('The traveller did not send the proposal.');
    expect(result.takeId).toBe(take.takeId);
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('The fictional lamp stayed lit.');
    expect(await db.chapters.count()).toBe(1);
    await expect(repository.saveTranslation(snapshot.guard, { ...translation, text: 'A competing late translation.' })).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('rejects translation after staged edits, deletion, reset or cancellation', async () => {
    const { diary, entry, take } = await source();
    const snapshot = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const controller = new AbortController(); controller.abort();
    await expect(repository.saveTranslation(snapshot.guard, translation, controller.signal)).rejects.toMatchObject({ code: 'CONFLICT' });
    await repository.writeDraft(diary.diaryId, entry.entryId, 'An unfinished edit.', entry.revision, entry.draftRevision);
    await expect(repository.saveTranslation(snapshot.guard, translation)).rejects.toMatchObject({ code: 'CONFLICT' });
    await repository.deleteEntry(diary.diaryId, entry.entryId, entry.revision, (await repository.getEntry(diary.diaryId, entry.entryId))!.draftRevision);
    await expect(repository.saveTranslation(snapshot.guard, translation)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    await expect(repository.saveTranslation(snapshot.guard, translation)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
    expect(await db.takes.count()).toBe(0);
  });

  it('keeps an expanded translation readable even when its text is longer than the input limit', async () => {
    const { diary, take } = await source(); const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const expanded = 'एक काल्पनिक वाक्य। '.repeat(80);
    const result = await repository.saveTranslation(guard, { ...translation, text: expanded });
    expect(result.translation?.text).toBe(expanded);
    expect(result.scene).toBe(take.scene);
  });

  it('rolls back translation if cancelled after the callback and before transaction completion', async () => {
    const { diary, take } = await source(); const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const controller = new AbortController(); const transaction = db.transaction.bind(db);
    vi.spyOn(db, 'transaction').mockImplementation(((...args: unknown[]) => {
      const callback = args.at(-1) as () => Promise<unknown>;
      return (transaction as (...args: unknown[]) => unknown)(...args.slice(0, -1), async () => { const result = await callback(); controller.abort(); return result; });
    }) as typeof db.transaction);
    await expect(repository.saveTranslation(guard, translation, controller.signal)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect((await db.takes.get([diary.diaryId, take.takeId]))?.translation).toBeNull();
  });

  it('scopes narrator preference by diary, style and language and clears it on reset', async () => {
    const { diary } = await source(); const sample = await repository.openWorkspace('mock', 'sample');
    expect(await repository.getNarratorPreference(diary.diaryId, 'fantasy', 'en-IN')).toBeNull();
    await repository.setNarratorPreference(diary.diaryId, 'fantasy', 'en-IN', 'saved-voice-a');
    await repository.setNarratorPreference(diary.diaryId, 'comedy', 'hi-IN', 'saved-voice-b');
    expect(await repository.getNarratorPreference(diary.diaryId, 'fantasy', 'en-IN')).toBe('saved-voice-a');
    expect(await repository.getNarratorPreference(diary.diaryId, 'fantasy', 'hi-IN')).toBeNull();
    expect(await repository.getNarratorPreference(sample.diaryId, 'fantasy', 'en-IN')).toBeNull();
    const replacement = await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    expect(await repository.getNarratorPreference(replacement.diaryId, 'fantasy', 'en-IN')).toBeNull();
    await expect(repository.setNarratorPreference(diary.diaryId, 'fantasy', 'en-IN', 'late')).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
  });
});

async function clipFor(guard: TakeGuard, options: Partial<AudioIdentity> = {}, bytes = 64): Promise<AudioClip> {
  const take = (await repository.getTakeSnapshot(guard.diaryId, guard.takeId)).take;
  const identity: AudioIdentity = { diaryId: guard.diaryId, takeId: guard.takeId, text: take.scene, language: take.language,
    provider: 'fixture', model: 'approved-recording-v1', voiceId: 'test-recording-a', format: 'wav', delivery: 'plain', rulesVersion: 1, partIndex: 0, finalScript: take.scene, ...options };
  const blob = new Blob([new Uint8Array(bytes)], { type: 'audio/wav' });
  return { ...identity, cacheKey: audioCacheKey(identity), blob, size: blob.size, lastPlayedAt: null };
}

describe('exact local replay ownership', () => {
  it('includes every text, setting and part field in cache identity', async () => {
    const { diary, take } = await source(); const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const clip = await clipFor(guard); const first = clip.cacheKey;
    for (const replacement of [{ text: 'Another passage.' }, { takeId: 'another-take' }, { diaryId: 'another-diary' },
      { language: 'hi-IN' as const }, { provider: 'recorded-other' }, { model: 'other-model' }, { voiceId: 'another-voice' },
      { format: 'mp3' }, { delivery: 'directed' as const }, { rulesVersion: 2 }, { partIndex: 1 }, { finalScript: '<whisper>Another passage.' }]) {
      expect(audioCacheKey({ ...clip, ...replacement })).not.toBe(first);
    }
  });

  it('keeps original replay while replacing translation and rejects late translated audio', async () => {
    const { diary, take } = await source(); const start = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const original = await clipFor(start.guard); await repository.saveAudio(start.guard, original);
    await repository.saveTranslation(start.guard, translation);
    const translated = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const alternate = await clipFor(translated.guard, { language: 'hi-IN', text: translation.text, finalScript: translation.text });
    await repository.saveAudio(translated.guard, alternate);
    await repository.saveTranslation(translated.guard, { ...translation, text: 'यात्री ने फिर भी प्रस्ताव नहीं भेजा।' });
    expect((await repository.listAudio(diary.diaryId, take.takeId)).map(clip => clip.cacheKey)).toEqual([original.cacheKey]);
    await expect(repository.saveAudio(translated.guard, alternate)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(await repository.getCachedAudio(diary.diaryId, original.cacheKey)).toMatchObject({ text: take.scene, provider: 'fixture', model: 'approved-recording-v1' });
    await repository.touchAudio(diary.diaryId, original.cacheKey);
    expect((await repository.getCachedAudio(diary.diaryId, original.cacheKey))?.lastPlayedAt).toMatch(/^\d{4}-/);
  });

  it('rejects mismatched planned scripts and late or cancelled cache writes', async () => {
    const { diary, entry, take } = await source(); const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const wrong = await clipFor(guard, { finalScript: 'Unrelated words.' });
    await expect(repository.saveAudio(guard, wrong)).rejects.toMatchObject({ code: 'CONFLICT' });
    const clip = await clipFor(guard); const controller = new AbortController(); controller.abort();
    await expect(repository.saveAudio(guard, clip, controller.signal)).rejects.toMatchObject({ code: 'CONFLICT' });
    await repository.deleteEntry(diary.diaryId, entry.entryId, entry.revision, (await repository.getEntry(diary.diaryId, entry.entryId))!.draftRevision);
    await expect(repository.saveAudio(guard, clip)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    await expect(repository.saveAudio(guard, clip)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
    expect(await db.audio.count()).toBe(0);
  });

  it('evicts least-recent replay at the local cache limit without touching other workspaces', async () => {
    const { diary, take } = await source(); const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const sample = await repository.openWorkspace('mock', 'sample');
    await db.audio.put({ ...(await clipFor(guard)), diaryId: sample.diaryId, cacheKey: 'unrelated-sample-cache' });
    for (let index = 0; index < 5; index++) {
      const clip = await clipFor(guard, { voiceId: `test-${index}` }, 4 * 1024 * 1024);
      clip.lastPlayedAt = `2026-12-25T00:00:0${index}.000Z`;
      await repository.saveAudio(guard, clip);
    }
    const extra = await clipFor(guard, { voiceId: 'new-test' }, 4 * 1024 * 1024);
    await repository.saveAudio(guard, extra);
    const cached = await repository.listAudio(diary.diaryId, take.takeId);
    expect(cached.map(clip => clip.voiceId)).not.toContain('test-0');
    expect(cached.map(clip => clip.voiceId)).toContain('new-test');
    expect(cached.reduce((sum, clip) => sum + clip.size, 0)).toBeLessThanOrEqual(20 * 1024 * 1024);
    expect(await db.audio.get('unrelated-sample-cache')).toBeDefined();
  });

  it('recovers a cache quota failure by evicting older replay without touching the original', async () => {
    const { diary, entry, take } = await source(); const { guard } = await repository.getTakeSnapshot(diary.diaryId, take.takeId);
    const old = await clipFor(guard, { voiceId: 'older-test-recording' }); await repository.saveAudio(guard, old);
    const clip = await clipFor(guard, { voiceId: 'newer-test-recording' });
    const put = db.audio.put.bind(db.audio); let failed = false;
    vi.spyOn(db.audio, 'put').mockImplementation((async (...args: Parameters<typeof put>) => {
      if (!failed) { failed = true; throw new DOMException('Synthetic browser quota', 'QuotaExceededError'); }
      return put(...args);
    }) as typeof put);
    await repository.saveAudio(guard, clip);
    expect((await repository.listAudio(diary.diaryId, take.takeId)).map(clip => clip.voiceId)).toEqual(['newer-test-recording']);
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('The fictional lamp stayed lit.');
  });
});
