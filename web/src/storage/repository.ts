import type { Language, ServerProfile, StoryStyle } from '../../../contracts/api';
import Dexie, { type Transaction } from 'dexie';
import { DiaryDatabase } from './database';
import type { Diary, Entry, Take, MemorySnapshot, WorkspacePurpose } from './models';
import type { StoryResult } from '../api/stories';
import sample from '../../../fixtures/blue-door-comparison.json';

export const DEFAULT_WORLD_SETTING = 'A city where hidden doors appear at dusk.';
export type StorageErrorCode = 'STORAGE_UNAVAILABLE' | 'CONFLICT' | 'WORKSPACE_CHANGED' | 'NOT_FOUND' | 'CHAPTER_LOCKED' | 'INVALID_SETTING' | 'EMPTY_ENTRY';
export class StorageError extends Error {
  constructor(public readonly code: StorageErrorCode) { super(code); this.name = 'StorageError'; }
}
export interface StoryGuard {
  diaryId: string; entryId: string; sourceRevision: number; draftRevision: number;
  style: StoryStyle; bookRevision: number | null; expectedTakeId: string | null;
}
export interface StorySnapshot {
  diary: Diary; entry: Entry; takes: Take[]; memory: MemorySnapshot | null;
  accepted: boolean; guard: StoryGuard;
}

export class DiaryRepository {
  constructor(public readonly db = new DiaryDatabase()) {}
  private async storage<T>(operation: () => Promise<T>): Promise<T> {
    try { return await operation(); }
    catch (error) {
      if (error instanceof StorageError) throw error;
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
  }
  private newDiary(profile: ServerProfile, purpose: WorkspacePurpose): Diary {
    const now = new Date().toISOString();
    return { diaryId: crypto.randomUUID(), workspaceKey: `${profile}:${purpose}`, profile, purpose,
      setting: purpose === 'sample' ? DEFAULT_WORLD_SETTING : null, setupComplete: purpose === 'sample',
      latestChapterNumber: 0, bookRevision: 0, activeDraftId: null, createdAt: now, updatedAt: now };
  }
  private async seedSample(diary: Diary): Promise<void> {
    if (diary.purpose !== 'sample') return;
    const timestamp = '2026-12-25T00:00:00.000Z';
    await this.db.entries.add({ diaryId: diary.diaryId, entryId: crypto.randomUUID(), localDate: '2026-12-25',
      createdAt: timestamp, updatedAt: timestamp, originalText: sample.sourceEntry, draftText: null,
      revision: 1, draftRevision: 0, savedAt: timestamp });
  }
  private async activeDiary(diaryId: string): Promise<Diary> {
    const diary = await this.db.diaries.get(diaryId);
    if (!diary) throw new StorageError('WORKSPACE_CHANGED');
    return diary;
  }
  async openWorkspace(profile: ServerProfile, purpose: WorkspacePurpose): Promise<Diary> {
    return this.storage(() => this.db.transaction('rw', this.db.diaries, this.db.entries, async () => {
      const existing = await this.db.diaries.where('workspaceKey').equals(`${profile}:${purpose}`).first();
      if (existing) return existing;
      const diary = this.newDiary(profile, purpose);
      await this.db.diaries.add(diary);
      await this.seedSample(diary);
      return diary;
    }));
  }
  async completeSetup(diaryId: string, answer: string): Promise<Diary> {
    const setting = answer.trim() || DEFAULT_WORLD_SETTING;
    if (Array.from(setting).length > 240) throw new StorageError('INVALID_SETTING');
    return this.storage(() => this.db.transaction('rw', this.db.diaries, async () => {
      const diary = await this.activeDiary(diaryId);
      if (diary.setupComplete) {
        if (diary.setting !== setting) throw new StorageError('CONFLICT');
        return diary;
      }
      const updated = { ...diary, setting, setupComplete: true, updatedAt: new Date().toISOString() };
      await this.db.diaries.put(updated);
      return updated;
    }));
  }
  async getDiary(diaryId: string): Promise<Diary | undefined> { return this.storage(() => this.db.diaries.get(diaryId)); }
  async listEntries(diaryId: string): Promise<Entry[]> {
    return this.storage(async () => {
      const entries = await this.db.entries.where('diaryId').equals(diaryId).filter(entry => entry.originalText !== null).toArray();
      return entries.sort((left, right) => right.localDate.localeCompare(left.localDate)
        || (right.savedAt ?? '').localeCompare(left.savedAt ?? '') || right.entryId.localeCompare(left.entryId));
    });
  }
  async getEntry(diaryId: string, entryId: string): Promise<Entry | undefined> {
    return this.storage(() => this.db.entries.get([diaryId, entryId]));
  }
  async listTakes(diaryId: string, entryId: string): Promise<Take[]> {
    return this.storage(() => this.db.takes.where('[diaryId+entryId]').equals([diaryId, entryId]).toArray());
  }
  async getStorySnapshot(diaryId: string, entryId: string, style: StoryStyle): Promise<StorySnapshot> {
    return this.storage(() => this.db.transaction('r', this.db.tables, async () => {
      const diary = await this.activeDiary(diaryId);
      const entry = await this.db.entries.get([diaryId, entryId]);
      if (!entry || entry.originalText === null) throw new StorageError('NOT_FOUND');
      const takes = await this.db.takes.where('[diaryId+entryId]').equals([diaryId, entryId]).toArray();
      const chapter = await this.db.chapters.where('[diaryId+entryId]').equals([diaryId, entryId]).first();
      const head = diary.latestChapterNumber ? await this.db.chapters.get([diaryId, diary.latestChapterNumber]) : undefined;
      return { diary, entry, takes, memory: head?.memory ?? null, accepted: Boolean(chapter),
        guard: { diaryId, entryId, sourceRevision: entry.revision, draftRevision: entry.draftRevision, style,
          bookRevision: style === 'fantasy' ? diary.bookRevision : null,
          expectedTakeId: takes.find(take => take.style === style)?.takeId ?? null } };
    }));
  }
  async commitTake(guard: StoryGuard, reviewedExcerpt: string, language: Language, result: StoryResult, signal?: AbortSignal): Promise<Take> {
    return this.storage(async () => {
      let transaction: Transaction | undefined;
      const abort = () => transaction?.abort();
      signal?.addEventListener('abort', abort, { once: true });
      try { return await this.db.transaction('rw', this.db.tables, async () => {
      transaction = Dexie.currentTransaction;
      if (signal?.aborted) throw new StorageError('CONFLICT');
      const diary = await this.activeDiary(guard.diaryId);
      const entry = await this.db.entries.get([guard.diaryId, guard.entryId]);
      if (!entry || entry.originalText === null) throw new StorageError('NOT_FOUND');
      if (entry.revision !== guard.sourceRevision || entry.draftRevision !== guard.draftRevision
        || (guard.style === 'fantasy' && diary.bookRevision !== guard.bookRevision)) throw new StorageError('CONFLICT');
      const current = await this.db.takes.where('[diaryId+entryId+style]').equals([guard.diaryId, guard.entryId, guard.style]).first();
      if ((current?.takeId ?? null) !== guard.expectedTakeId) throw new StorageError('CONFLICT');
      const chapter = await this.db.chapters.where('[diaryId+entryId]').equals([guard.diaryId, guard.entryId]).first();
      if (chapter?.takeId === current?.takeId && current) throw new StorageError('CHAPTER_LOCKED');
      const take: Take = { diaryId: guard.diaryId, takeId: crypto.randomUUID(), entryId: guard.entryId,
        sourceRevision: guard.sourceRevision, reviewedExcerpt, style: guard.style, baseBookRevision: guard.bookRevision,
        language, ...result.story, provider: result.provider, model: result.model, translation: null };
      if (signal?.aborted) throw new StorageError('CONFLICT');
      if (current) {
        await this.db.audio.where('[diaryId+takeId]').equals([guard.diaryId, current.takeId]).delete();
        await this.db.takes.delete([guard.diaryId, current.takeId]);
      }
      await this.db.takes.add(take);
      if (signal?.aborted) throw new StorageError('CONFLICT');
      return take;
      }); } catch (error) {
        if (signal?.aborted) throw new StorageError('CONFLICT');
        throw error;
      } finally { signal?.removeEventListener('abort', abort); }
    });
  }
  private async insertDraft(diary: Diary, localDate: string): Promise<Entry> {
    if (!diary.setupComplete) throw new StorageError('CONFLICT');
    const now = new Date().toISOString();
    const entry: Entry = { diaryId: diary.diaryId, entryId: crypto.randomUUID(), localDate,
      createdAt: now, updatedAt: now, originalText: null, draftText: '', revision: 0, draftRevision: 0, savedAt: null };
    await this.db.entries.add(entry);
    await this.db.diaries.put({ ...diary, activeDraftId: entry.entryId, updatedAt: now });
    return entry;
  }
  async getTodayDraft(diaryId: string, localDate: string): Promise<Entry> {
    return this.storage(() => this.db.transaction('rw', this.db.diaries, this.db.entries, async () => {
      const diary = await this.activeDiary(diaryId);
      if (!diary.setupComplete) throw new StorageError('CONFLICT');
      if (diary.activeDraftId) {
        const active = await this.db.entries.get([diaryId, diary.activeDraftId]);
        if (active?.originalText === null && active.draftText !== null) return active;
      }
      const drafts = await this.db.entries.where('diaryId').equals(diaryId)
        .filter(entry => entry.originalText === null && entry.draftText !== null).sortBy('updatedAt');
      const latest = drafts.at(-1);
      if (latest) {
        await this.db.diaries.put({ ...diary, activeDraftId: latest.entryId });
        return latest;
      }
      return this.insertDraft(diary, localDate);
    }));
  }
  async createDraft(diaryId: string, localDate: string): Promise<Entry> {
    return this.storage(() => this.db.transaction('rw', this.db.diaries, this.db.entries,
      async () => this.insertDraft(await this.activeDiary(diaryId), localDate)));
  }
  private async checkedEntry(diaryId: string, entryId: string, revision: number, draftRevision?: number) {
    const diary = await this.activeDiary(diaryId);
    const entry = await this.db.entries.get([diaryId, entryId]);
    if (!entry) throw new StorageError('NOT_FOUND');
    if (entry.revision !== revision || (draftRevision !== undefined && entry.draftRevision !== draftRevision)) {
      throw new StorageError('CONFLICT');
    }
    if (await this.db.chapters.where('[diaryId+entryId]').equals([diaryId, entryId]).count()) {
      throw new StorageError('CHAPTER_LOCKED');
    }
    return { diary, entry };
  }
  private async purgeEntryDerivatives(diaryId: string, entryId: string): Promise<void> {
    const takes = await this.db.takes.where('[diaryId+entryId]').equals([diaryId, entryId]).toArray();
    for (const take of takes) {
      await this.db.audio.where('[diaryId+takeId]').equals([diaryId, take.takeId]).delete();
    }
    await this.db.takes.where('[diaryId+entryId]').equals([diaryId, entryId]).delete();
  }
  async writeDraft(diaryId: string, entryId: string, text: string, revision: number, draftRevision: number): Promise<Entry> {
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const { diary, entry } = await this.checkedEntry(diaryId, entryId, revision, draftRevision);
      const now = new Date().toISOString();
      const updated = { ...entry, draftText: text, draftRevision: entry.draftRevision + 1, updatedAt: now };
      await this.db.entries.put(updated);
      await this.db.diaries.put({ ...diary, activeDraftId: entryId, updatedAt: now });
      return updated;
    }));
  }
  async saveEntry(diaryId: string, entryId: string, text: string, revision: number, draftRevision: number): Promise<Entry> {
    if (!text.trim()) throw new StorageError('EMPTY_ENTRY');
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const { diary, entry } = await this.checkedEntry(diaryId, entryId, revision, draftRevision);
      const now = new Date().toISOString();
      const changed = entry.originalText !== text;
      if (changed && entry.originalText !== null) await this.purgeEntryDerivatives(diaryId, entryId);
      const updated = { ...entry, originalText: text, draftText: null, revision: entry.revision + (changed ? 1 : 0),
        draftRevision: entry.draftRevision + 1, savedAt: entry.savedAt ?? now, updatedAt: now };
      await this.db.entries.put(updated);
      await this.db.diaries.put({ ...diary, activeDraftId: diary.activeDraftId === entryId ? null : diary.activeDraftId, updatedAt: now });
      return updated;
    }));
  }
  async discardEdit(diaryId: string, entryId: string, revision: number, draftRevision: number): Promise<Entry> {
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const { diary, entry } = await this.checkedEntry(diaryId, entryId, revision, draftRevision);
      const now = new Date().toISOString();
      const updated = { ...entry, draftText: entry.originalText === null ? '' : null, draftRevision: entry.draftRevision + 1, updatedAt: now };
      await this.db.entries.put(updated);
      await this.db.diaries.put({ ...diary,
        activeDraftId: diary.activeDraftId === entryId && entry.originalText !== null ? null : diary.activeDraftId, updatedAt: now });
      return updated;
    }));
  }
  async deleteEntry(diaryId: string, entryId: string, revision: number): Promise<void> {
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const { diary } = await this.checkedEntry(diaryId, entryId, revision);
      await this.purgeEntryDerivatives(diaryId, entryId);
      await this.db.entries.delete([diaryId, entryId]);
      await this.db.diaries.put({ ...diary, activeDraftId: diary.activeDraftId === entryId ? null : diary.activeDraftId,
        updatedAt: new Date().toISOString() });
    }));
  }
  async resetWorkspace(profile: ServerProfile, purpose: WorkspacePurpose, expectedDiaryId: string): Promise<Diary> {
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const current = await this.db.diaries.where('workspaceKey').equals(`${profile}:${purpose}`).first();
      if (!current || current.diaryId !== expectedDiaryId) throw new StorageError('WORKSPACE_CHANGED');
      for (const table of [this.db.entries, this.db.takes, this.db.chapters, this.db.audio]) {
        await table.where('diaryId').equals(expectedDiaryId).delete();
      }
      await this.db.diaries.delete(expectedDiaryId);
      const replacement = this.newDiary(profile, purpose);
      await this.db.diaries.add(replacement);
      await this.seedSample(replacement);
      return replacement;
    }));
  }
}
export const diaryRepository = new DiaryRepository();
