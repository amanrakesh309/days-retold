import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiaryDatabase } from './database';
import { DiaryRepository } from './repository';
import sampleFixture from '../../../fixtures/public-sample.json';

let db: DiaryDatabase;
let repository: DiaryRepository;
beforeEach(() => {
  db = new DiaryDatabase(`p1-storage-${crypto.randomUUID()}`);
  repository = new DiaryRepository(db);
});
afterEach(async () => { db.close(); await Dexie.delete(db.name); });

describe('workspace ownership', () => {
  it('reopens the same personal workspace without creating sample history', async () => {
    const diary = await repository.openWorkspace('mock', 'personal');
    expect(diary).toMatchObject({ workspaceKey: 'mock:personal', setupComplete: false, setting: null, latestChapterNumber: 0, bookRevision: 0 });
    expect((await repository.openWorkspace('mock', 'personal')).diaryId).toBe(diary.diaryId);
    expect(await db.entries.count()).toBe(0);
    expect(await db.takes.count()).toBe(0);
    expect(await db.chapters.count()).toBe(0);
    expect(await db.audio.count()).toBe(0);
  });

  it('keeps sample and provider-profile workspaces separate', async () => {
    const personal = await repository.openWorkspace('mock', 'personal');
    const sample = await repository.openWorkspace('mock', 'sample');
    const local = await repository.openWorkspace('local', 'personal');
    const restricted = await repository.openWorkspace('sarvam', 'personal');
    expect(new Set([personal.diaryId, sample.diaryId, local.diaryId, restricted.diaryId]).size).toBe(4);
    expect(await repository.listEntries(personal.diaryId)).toEqual([]);
    expect((await repository.listEntries(sample.diaryId)).map(entry => entry.originalText)).toEqual(sampleFixture.chapters.map(row => row.original).reverse());
    expect((await repository.getDiary(personal.diaryId))?.setupComplete).toBe(false);
  });
});

describe('local world setup', () => {
  it('commits the default world for a blank answer without adding a chapter', async () => {
    const diary = await repository.openWorkspace('mock', 'personal');
    expect(await repository.completeSetup(diary.diaryId, '   \n')).toMatchObject({
      diaryId: diary.diaryId, setupComplete: true, setting: 'A city where hidden doors appear at dusk.', latestChapterNumber: 0,
    });
    expect((await repository.getDiary(diary.diaryId))?.setting).toBe('A city where hidden doors appear at dusk.');
    expect(await db.chapters.count()).toBe(0);
  });

  it('remembers a custom world and rejects a competing setup that would replace it', async () => {
    const diary = await repository.openWorkspace('mock', 'personal');
    const setting = 'A floating city where letters travel by kite.';
    expect(await repository.completeSetup(diary.diaryId, setting)).toMatchObject({ setting, setupComplete: true });
    expect(await repository.completeSetup(diary.diaryId, setting)).toMatchObject({ setting });
    await expect(repository.completeSetup(diary.diaryId, 'A different world.')).rejects.toMatchObject({ code: 'CONFLICT' });
    expect((await repository.openWorkspace('mock', 'personal')).setting).toBe(setting);
  });

  it('counts Unicode code points at the world-setting boundary and preserves an invalid setup as incomplete', async () => {
    const diary = await repository.openWorkspace('mock', 'personal');
    await expect(repository.completeSetup(diary.diaryId, '🌿'.repeat(501))).rejects.toMatchObject({ code: 'INVALID_SETTING' });
    expect((await repository.getDiary(diary.diaryId))?.setupComplete).toBe(false);
    expect((await repository.completeSetup(diary.diaryId, '🌿'.repeat(500))).setting).toBe('🌿'.repeat(500));
  });
});

async function readyDiary() {
  const diary = await repository.openWorkspace('mock', 'personal');
  return repository.completeSetup(diary.diaryId, '');
}

describe('recoverable drafts and explicit originals', () => {
  it('recovers an uncommitted draft after reopening without listing it as an original', async () => {
    const diary = await readyDiary();
    const draft = await repository.getTodayDraft(diary.diaryId, '2026-12-25');
    expect(draft).toMatchObject({ originalText: null, draftText: '', localDate: '2026-12-25', revision: 0, draftRevision: 0 });
    const written = await repository.writeDraft(diary.diaryId, draft.entryId, 'A fictional unfinished thought.', 0, 0);
    expect(written).toMatchObject({ originalText: null, draftText: 'A fictional unfinished thought.', revision: 0, draftRevision: 1 });
    db.close();
    db = new DiaryDatabase(db.name);
    repository = new DiaryRepository(db);
    expect(await repository.getTodayDraft(diary.diaryId, '2026-12-26')).toMatchObject({ entryId: draft.entryId, localDate: '2026-12-25', draftText: 'A fictional unfinished thought.' });
    expect(await repository.listEntries(diary.diaryId)).toEqual([]);
  });

  it('preserves literal control-like text, whitespace and a maximum-length original exactly on explicit save', async () => {
    const diary = await readyDiary();
    const draft = await repository.createDraft(diary.diaryId, '2026-12-25');
    const prefix = '  <whisper>मैंने प्रस्ताव नहीं भेजा। [SIGH]\n';
    const original = prefix + 'Fictional long local diary text. '.repeat(120).slice(0, 2000 - Array.from(prefix).length - 3) + '\n  ';
    expect(Array.from(original)).toHaveLength(2000);
    const saved = await repository.saveEntry(diary.diaryId, draft.entryId, original, 0, 0);
    expect(saved).toMatchObject({ originalText: original, draftText: null, revision: 1, draftRevision: 1, localDate: '2026-12-25' });
    expect((await repository.getEntry(diary.diaryId, draft.entryId))?.originalText).toBe(original);
    expect((await repository.listEntries(diary.diaryId)).map(entry => entry.originalText)).toEqual([original]);
    expect((await repository.getDiary(diary.diaryId))?.activeDraftId).toBeNull();
    expect(await db.audio.count()).toBe(0);
  });

  it('keeps a staged edit separate until the writer explicitly commits it', async () => {
    const diary = await readyDiary();
    const draft = await repository.createDraft(diary.diaryId, '2026-12-24');
    const original = await repository.saveEntry(diary.diaryId, draft.entryId, 'Two fictional tests passed.', 0, 0);
    const edited = await repository.writeDraft(diary.diaryId, draft.entryId, 'Two passed; one is unresolved.', 1, 1);
    expect(edited).toMatchObject({ originalText: 'Two fictional tests passed.', draftText: 'Two passed; one is unresolved.', revision: 1, draftRevision: 2 });
    expect((await repository.listEntries(diary.diaryId))[0].originalText).toBe('Two fictional tests passed.');
    const saved = await repository.saveEntry(diary.diaryId, draft.entryId, edited.draftText!, 1, 2);
    expect(saved).toMatchObject({ originalText: 'Two passed; one is unresolved.', draftText: null, revision: 2, localDate: '2026-12-24', savedAt: original.savedAt });
  });

  it('discards a staged edit without changing the saved original or its revision', async () => {
    const diary = await readyDiary();
    const draft = await repository.createDraft(diary.diaryId, '2026-12-25');
    await repository.saveEntry(diary.diaryId, draft.entryId, 'The fictional original.', 0, 0);
    await repository.writeDraft(diary.diaryId, draft.entryId, 'An abandoned revision.', 1, 1);
    expect(await repository.discardEdit(diary.diaryId, draft.entryId, 1, 2)).toMatchObject({ originalText: 'The fictional original.', draftText: null, revision: 1, draftRevision: 3 });
  });

  it('keeps a saved entry staged edit in Diary instead of reopening it as a new Today page', async () => {
    const diary = await readyDiary();
    const original = await savedEntry(diary.diaryId, 'An older saved original.');
    await repository.writeDraft(diary.diaryId, original.entryId, 'An unfinished edit.', 1, 1);
    const today = await repository.getTodayDraft(diary.diaryId, '2026-12-26');
    expect(today).toMatchObject({ originalText: null, draftText: '', localDate: '2026-12-26' });
    expect(today.entryId).not.toBe(original.entryId);
    expect(await repository.getEntry(diary.diaryId, original.entryId)).toMatchObject({
      originalText: 'An older saved original.', draftText: 'An unfinished edit.', localDate: '2026-12-25', revision: 1,
    });
  });

  it('allows multiple independently saved entries on one local date', async () => {
    const diary = await readyDiary();
    const first = await repository.createDraft(diary.diaryId, '2026-12-25');
    await repository.saveEntry(diary.diaryId, first.entryId, 'First fictional moment.', 0, 0);
    const second = await repository.getTodayDraft(diary.diaryId, '2026-12-25');
    expect(second.entryId).not.toBe(first.entryId);
    await repository.saveEntry(diary.diaryId, second.entryId, 'Second fictional moment.', 0, 0);
    expect((await repository.listEntries(diary.diaryId)).map(entry => entry.originalText).sort()).toEqual(['First fictional moment.', 'Second fictional moment.']);
    expect(await db.entries.where('[diaryId+localDate]').equals([diary.diaryId, '2026-12-25']).count()).toBe(2);
  });

  it('rejects stale draft writers and a late autosave after an explicit save', async () => {
    const diary = await readyDiary();
    const draft = await repository.createDraft(diary.diaryId, '2026-12-25');
    await repository.writeDraft(diary.diaryId, draft.entryId, 'The first tab won.', 0, 0);
    await expect(repository.writeDraft(diary.diaryId, draft.entryId, 'Stale second tab.', 0, 0)).rejects.toMatchObject({ code: 'CONFLICT' });
    await repository.saveEntry(diary.diaryId, draft.entryId, 'Explicitly saved first tab.', 0, 1);
    await expect(repository.writeDraft(diary.diaryId, draft.entryId, 'Late autosave.', 0, 1)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(await repository.getEntry(diary.diaryId, draft.entryId)).toMatchObject({ originalText: 'Explicitly saved first tab.', draftText: null });
  });

  it('does not turn a blank page into a committed entry', async () => {
    const diary = await readyDiary();
    const draft = await repository.createDraft(diary.diaryId, '2026-12-25');
    await expect(repository.saveEntry(diary.diaryId, draft.entryId, ' \n ', 0, 0)).rejects.toMatchObject({ code: 'EMPTY_ENTRY' });
    expect(await repository.listEntries(diary.diaryId)).toEqual([]);
    expect((await repository.getEntry(diary.diaryId, draft.entryId))?.revision).toBe(0);
  });
});

async function savedEntry(diaryId: string, text = 'A fictional saved original.') {
  const draft = await repository.createDraft(diaryId, '2026-12-25');
  return repository.saveEntry(diaryId, draft.entryId, text, 0, 0);
}

async function seedDerivatives(diaryId: string, entryId: string) {
  await db.takes.add({ diaryId, entryId, takeId: `${entryId}-fantasy`, sourceRevision: 1,
    reviewedExcerpt: 'An approved fictional excerpt.', style: 'fantasy', baseBookRevision: 0,
    language: 'en-IN', title: 'A fictional take', scene: 'A blue door answered.', cues: [], proposal: null,
    translation: { text: 'नीले दरवाज़े ने जवाब दिया।', language: 'hi-IN' }, provider: 'fixture', model: 'fixture-v1' });
  for (const voiceId of ['fictional-voice-a', 'fictional-voice-b']) {
    await db.audio.add({ cacheKey: `${entryId}-${voiceId}`, diaryId, takeId: `${entryId}-fantasy`,
      text: 'A blue door answered.', language: 'en-IN', voiceId, model: 'fixture-v1', provider: 'fixture',
      format: 'audio/wav', delivery: 'plain', rulesVersion: 1, partIndex: 0, finalScript: 'A blue door answered.',
      blob: new Blob([]), size: 0, lastPlayedAt: null });
  }
}

async function seedChapter(diaryId: string, entryId: string) {
  await db.chapters.add({ diaryId, entryId, number: 1, takeId: `${entryId}-fantasy`, acceptedAt: '2026-12-25T00:00:00.000Z',
    memory: { bookTitle: 'A fictional book', alias: 'The Architect', facts: [], recap: 'A door answered.', thread: null } });
}

describe('safe corrections and workspace reset', () => {
  it('keeps a take valid when an unchanged original is explicitly saved again', async () => {
    const diary = await readyDiary();
    const entry = await savedEntry(diary.diaryId);
    await seedDerivatives(diary.diaryId, entry.entryId);
    expect((await repository.saveEntry(diary.diaryId, entry.entryId, 'A fictional saved original.', 1, 1)).revision).toBe(1);
    expect(await db.takes.count()).toBe(1);
    expect(await db.audio.count()).toBe(2);
  });

  it('removes only the edited entry derivatives when committing a changed original', async () => {
    const diary = await readyDiary();
    const entry = await savedEntry(diary.diaryId);
    const other = await savedEntry(diary.diaryId, 'Another fictional original.');
    await seedDerivatives(diary.diaryId, entry.entryId);
    await seedDerivatives(diary.diaryId, other.entryId);
    await repository.saveEntry(diary.diaryId, entry.entryId, 'A revised original.', 1, 1);
    expect(await db.takes.where('[diaryId+entryId]').equals([diary.diaryId, entry.entryId]).count()).toBe(0);
    expect(await db.audio.where('[diaryId+takeId]').equals([diary.diaryId, `${entry.entryId}-fantasy`]).count()).toBe(0);
    expect(await db.takes.count()).toBe(1);
    expect(await db.audio.count()).toBe(2);
  });

  it('deletes an original and its derivatives without allowing a late write to restore it', async () => {
    const diary = await readyDiary();
    const entry = await savedEntry(diary.diaryId);
    const other = await savedEntry(diary.diaryId, 'An unrelated original.');
    await seedDerivatives(diary.diaryId, entry.entryId);
    await repository.deleteEntry(diary.diaryId, entry.entryId, 1, entry.draftRevision);
    expect(await repository.getEntry(diary.diaryId, entry.entryId)).toBeUndefined();
    expect((await repository.listEntries(diary.diaryId)).map(row => row.entryId)).toEqual([other.entryId]);
    expect(await db.takes.count()).toBe(0);
    expect(await db.audio.count()).toBe(0);
    await expect(repository.writeDraft(diary.diaryId, entry.entryId, 'A late result.', 1, 1)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('rejects a stale delete after another tab commits an edit', async () => {
    const diary = await readyDiary();
    const entry = await savedEntry(diary.diaryId);
    await repository.saveEntry(diary.diaryId, entry.entryId, 'An updated original.', 1, 1);
    await expect(repository.deleteEntry(diary.diaryId, entry.entryId, 1, entry.draftRevision)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('An updated original.');
  });

  it('allows staging while changed accepted originals require explicit rollback consent', async () => {
    const diary = await readyDiary();
    const entry = await savedEntry(diary.diaryId);
    await seedDerivatives(diary.diaryId, entry.entryId);
    await seedChapter(diary.diaryId, entry.entryId);
    const staged = await repository.writeDraft(diary.diaryId, entry.entryId, 'A staged change.', 1, 1);
    await expect(repository.saveEntry(diary.diaryId, entry.entryId, 'A changed original.', staged.revision, staged.draftRevision)).rejects.toMatchObject({ code: 'CHAPTER_LOCKED' });
    await expect(repository.deleteEntry(diary.diaryId, entry.entryId, staged.revision, staged.draftRevision)).rejects.toMatchObject({ code: 'CHAPTER_LOCKED' });
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('A fictional saved original.');
  });

  it('clears every personal store and rotates its ID while preserving the sample', async () => {
    const diary = await readyDiary();
    const entry = await savedEntry(diary.diaryId);
    await seedDerivatives(diary.diaryId, entry.entryId);
    await seedChapter(diary.diaryId, entry.entryId);
    const sample = await repository.openWorkspace('mock', 'sample');
    const reset = await repository.resetWorkspace('mock', 'personal', diary.diaryId);
    expect(reset).toMatchObject({ workspaceKey: 'mock:personal', setting: null, setupComplete: false, latestChapterNumber: 0, bookRevision: 0 });
    expect(reset.diaryId).not.toBe(diary.diaryId);
    expect(await repository.getDiary(diary.diaryId)).toBeUndefined();
    for (const table of [db.entries, db.takes, db.chapters, db.audio]) {
      expect(await table.where('diaryId').equals(diary.diaryId).count()).toBe(0);
    }
    expect((await repository.openWorkspace('mock', 'sample')).diaryId).toBe(sample.diaryId);
    expect((await repository.listEntries(sample.diaryId))[0].originalText).toBe('I finally let someone hear the story I wrote.');
    await expect(repository.writeDraft(diary.diaryId, entry.entryId, 'Late after reset.', 1, 1)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
    await expect(repository.resetWorkspace('mock', 'personal', diary.diaryId)).rejects.toMatchObject({ code: 'WORKSPACE_CHANGED' });
    expect((await repository.openWorkspace('mock', 'personal')).diaryId).toBe(reset.diaryId);
  });

  it('resets only the fictional sample and leaves the personal marker and world intact', async () => {
    const personal = await readyDiary();
    const marker = await savedEntry(personal.diaryId, 'PERSONAL_FICTIONAL_MARKER');
    const sample = await repository.openWorkspace('mock', 'sample');
    const sampleEntry = (await repository.listEntries(sample.diaryId))[0];
    const impact = await repository.previewCorrection(sample.diaryId, sampleEntry.entryId, 1, 0);
    await repository.saveEntry(sample.diaryId, sampleEntry.entryId, 'SAMPLE_FICTIONAL_MARKER', 1, 0, impact);
    const reset = await repository.resetWorkspace('mock', 'sample', sample.diaryId);
    expect(reset.diaryId).not.toBe(sample.diaryId);
    expect(reset).toMatchObject({ setting: 'A city where hidden doors appear at dusk.', setupComplete: true });
    expect((await repository.listEntries(reset.diaryId)).map(row => row.originalText)).toEqual(sampleFixture.chapters.map(row => row.original).reverse());
    expect((await repository.getEntry(personal.diaryId, marker.entryId))?.originalText).toBe('PERSONAL_FICTIONAL_MARKER');
    expect((await repository.getDiary(personal.diaryId))?.setting).toBe('A city where hidden doors appear at dusk.');
  });

  it('rolls back derivative removal when a save fails before commit', async () => {
    const diary = await readyDiary();
    const entry = await savedEntry(diary.diaryId);
    await seedDerivatives(diary.diaryId, entry.entryId);
    db.entries.hook('updating', () => { throw new DOMException('FICTIONAL_PRIVATE_MARKER', 'QuotaExceededError'); });
    await expect(repository.saveEntry(diary.diaryId, entry.entryId, 'A failed replacement.', 1, 1)).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE', message: 'STORAGE_UNAVAILABLE' });
    expect((await repository.getEntry(diary.diaryId, entry.entryId))?.originalText).toBe('A fictional saved original.');
    expect(await db.takes.count()).toBe(1);
    expect(await db.audio.count()).toBe(2);
  });

  it('rolls back an entire sample reset when reseeding fails', async () => {
    const sample = await repository.openWorkspace('mock', 'sample');
    const original = (await repository.listEntries(sample.diaryId))[0];
    const before = await repository.getBookSnapshot(sample.diaryId);
    db.entries.hook('creating', () => { throw new DOMException('FICTIONAL_SEED_FAILURE', 'QuotaExceededError'); });
    await expect(repository.resetWorkspace('mock', 'sample', sample.diaryId)).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
    expect((await repository.openWorkspace('mock', 'sample')).diaryId).toBe(sample.diaryId);
    expect((await repository.getEntry(sample.diaryId, original.entryId))?.originalText).toBe('I finally let someone hear the story I wrote.');
    expect(await repository.getBookSnapshot(sample.diaryId)).toEqual(before);
    expect(await db.takes.count()).toBe(4);
  });

  it('maps denied IndexedDB access to a safe failure without exposing native payloads', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => { throw new DOMException('FICTIONAL_PRIVATE_MARKER', 'SecurityError'); });
    await expect(repository.openWorkspace('mock', 'personal')).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE', message: 'STORAGE_UNAVAILABLE' });
  });
});
