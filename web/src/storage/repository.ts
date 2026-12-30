import { DIARY_TEXT_LIMIT, WORLD_SETTING_LIMIT, textLength } from '../domain/input-limits';
import { isLanguage } from '../../../contracts/languages';
import { validArtwork, validRecordingPreferences, type BookArtworkId, type RecordingPreferences } from '../domain/preferences';
import type { FantasyContext, Language, ServerProfile, StoryStyle } from '../../../contracts/api';
import Dexie, { type Transaction, type Table } from 'dexie';
import { DiaryDatabase } from './database';
import type { Diary, Entry, Take, MemorySnapshot, WorkspacePurpose, SavedTranslation, AudioClip, Chapter } from './models';
import { audioCacheKey } from './audio-identity';
import { planNarration } from '../domain/narration/planner';
import type { StoryResult } from '../api/stories';
import { validateStoryForRequest } from '../api/stories';
import { preparedSample } from './prepared-sample';
import { previewMemory, MemoryReviewError, type MemoryDecision } from '../domain/book/memory';
import { recentChapter, sceneEnding } from '../domain/story/context';
export type { MemoryDecision } from '../domain/book/memory';
export { proposeMemory, previewMemory, MemoryReviewError } from '../domain/book/memory';

export const DEFAULT_WORLD_SETTING = 'A city where hidden doors appear at dusk.';
export type StorageErrorCode = 'STORAGE_UNAVAILABLE' | 'CONFLICT' | 'WORKSPACE_CHANGED' | 'NOT_FOUND' | 'CHAPTER_LOCKED' | 'INVALID_SETTING' | 'EMPTY_ENTRY' | 'ENTRY_TOO_LONG';
export class StorageError extends Error {
  constructor(public readonly code: StorageErrorCode) { super(code); this.name = 'StorageError'; }
}
export interface StoryGuard {
  diaryId: string; entryId: string; sourceRevision: number; draftRevision: number;
  style: StoryStyle; bookRevision: number | null; expectedTakeId: string | null;
}
export interface StorySnapshot {
  diary: Diary; entry: Entry; takes: Take[]; memory: MemorySnapshot | null;
  accepted: boolean; chapter: Chapter | null; guard: StoryGuard;
  recentChapters: import('../../../contracts/api').RecentChapter[];
  lastSceneEnding?: string;
}
export interface TakeGuard {
  diaryId: string; entryId: string; takeId: string; sourceRevision: number; draftRevision: number; translationRevision: number;
}
export interface TakeSnapshot { diary: Diary; entry: Entry; take: Take; guard: TakeGuard }

export interface AcceptanceGuard {
  diaryId: string; entryId: string; takeId: string; sourceRevision: number; draftRevision: number; bookRevision: number;
}
export interface AcceptanceSnapshot {
  diary: Diary; entry: Entry; take: Take; memory: MemorySnapshot | null; guard: AcceptanceGuard; chapter: Chapter | null;
}
export interface BookSnapshot { diary: Diary; chapters: { chapter: Chapter; take: Take }[]; memory: MemorySnapshot | null }
export interface LibrarySnapshot { diary: Diary; entries: Entry[]; takes: Take[]; chapters: Chapter[] }
export interface CorrectionGuard {
  diaryId: string; entryId: string; sourceRevision: number; draftRevision: number; bookRevision: number;
  firstRemovedNumber: number | null; count: number;
}

export class DiaryRepository {
  constructor(public readonly db = new DiaryDatabase()) {}
  async getLibrarySnapshot(diaryId: string): Promise<LibrarySnapshot> {
    return this.storage(() => this.db.transaction('r', this.db.diaries, this.db.entries, this.db.takes, this.db.chapters, async () => {
      const diary = await this.activeDiary(diaryId);
      const entries = await this.db.entries.where('diaryId').equals(diaryId).filter(entry => entry.originalText !== null).toArray();
      entries.sort((a,b) => b.localDate.localeCompare(a.localDate) || (b.savedAt ?? '').localeCompare(a.savedAt ?? ''));
      const sources = new Map(entries.map(entry => [entry.entryId, entry]));
      const takes = (await this.db.takes.where('diaryId').equals(diaryId).toArray()).filter(take => sources.get(take.entryId)?.revision === take.sourceRevision);
      const chapters = await this.db.chapters.where('diaryId').equals(diaryId).sortBy('number');
      if (chapters.length !== diary.latestChapterNumber || chapters.some((chapter, index) => chapter.number !== index + 1 || !takes.some(take => take.takeId === chapter.takeId && take.entryId === chapter.entryId && take.style === 'fantasy'))) throw new StorageError('CONFLICT');
      return { diary, entries, takes, chapters };
    }));
  }
  /** Diary navigation includes staged pages; archive/calendar counts still use committed originals only. */
  async getDiaryPages(diaryId: string): Promise<Entry[]> {
    return this.storage(() => this.db.transaction('r', this.db.diaries, this.db.entries, async () => {
      await this.activeDiary(diaryId);
      const pages = await this.db.entries.where('diaryId').equals(diaryId).toArray();
      return pages.sort((a, b) => a.localDate.localeCompare(b.localDate)
        || a.createdAt.localeCompare(b.createdAt)
        || Number(a.originalText === null) - Number(b.originalText === null)
        || (a.savedAt ?? '').localeCompare(b.savedAt ?? '') || a.entryId.localeCompare(b.entryId));
    }));
  }
  async setWorldSetting(diaryId: string, answer: string, expectedBookRevision: number): Promise<Diary> {
    const setting = answer.trim() || DEFAULT_WORLD_SETTING;
    if (textLength(setting) > WORLD_SETTING_LIMIT) throw new StorageError('INVALID_SETTING');
    return this.storage(() => this.db.transaction('rw', this.db.diaries, async () => {
      const diary = await this.activeDiary(diaryId);
      if (diary.bookRevision !== expectedBookRevision) throw new StorageError('CONFLICT');
      if (diary.setting === setting && diary.setupComplete) return diary;
      const updated = { ...diary, setting, setupComplete: true, bookRevision: diary.bookRevision + 1, updatedAt: new Date().toISOString() };
      await this.db.diaries.put(updated); return updated;
    }));
  }
  async getBookSnapshot(diaryId: string): Promise<BookSnapshot> {
    return this.storage(() => this.db.transaction('r', this.db.tables, async () => {
      const diary = await this.activeDiary(diaryId);
      const chapters = await this.db.chapters.where('diaryId').equals(diaryId).sortBy('number');
      const rows: BookSnapshot['chapters'] = [];
      for (const chapter of chapters) {
        const take = await this.db.takes.get([diaryId, chapter.takeId]);
        if (!take || take.style !== 'fantasy' || take.entryId !== chapter.entryId) throw new StorageError('CONFLICT');
        rows.push({ chapter, take });
      }
      if (rows.length !== diary.latestChapterNumber || rows.some((row, index) => row.chapter.number !== index + 1)) throw new StorageError('CONFLICT');
      return { diary, chapters: rows, memory: chapters.at(-1)?.memory ?? null };
    }));
  }
  async getAcceptanceSnapshot(diaryId: string, takeId: string): Promise<AcceptanceSnapshot> {
    return this.storage(() => this.db.transaction('r', this.db.tables, async () => {
      const diary = await this.activeDiary(diaryId);
      const take = await this.db.takes.get([diaryId, takeId]);
      if (!take) throw new StorageError('NOT_FOUND');
      if (take.style !== 'fantasy') throw new StorageError('CONFLICT');
      const entry = await this.db.entries.get([diaryId, take.entryId]);
      if (!entry || entry.originalText === null || entry.revision !== take.sourceRevision) throw new StorageError('NOT_FOUND');
      const chapter = await this.db.chapters.where('[diaryId+entryId]').equals([diaryId, entry.entryId]).first();
      const head = diary.latestChapterNumber ? await this.db.chapters.get([diaryId, diary.latestChapterNumber]) : undefined;
      return { diary, entry, take, memory: head?.memory ?? null, chapter: chapter ?? null,
        guard: { diaryId, entryId: entry.entryId, takeId, sourceRevision: entry.revision, draftRevision: entry.draftRevision, bookRevision: diary.bookRevision } };
    }));
  }
  async acceptChapter(guard: AcceptanceGuard, decision: MemoryDecision, signal?: AbortSignal): Promise<Chapter> {
    return this.storage(() => this.cancellableWrite(signal, async () => {
      const diary = await this.activeDiary(guard.diaryId);
      const entry = await this.db.entries.get([guard.diaryId, guard.entryId]);
      if (!entry || entry.originalText === null) throw new StorageError('NOT_FOUND');
      const existing = await this.db.chapters.where('[diaryId+entryId]').equals([guard.diaryId, guard.entryId]).first();
      if (existing) {
        if (existing.takeId === guard.takeId) return existing;
        throw new StorageError('CONFLICT');
      }
      const take = await this.db.takes.get([guard.diaryId, guard.takeId]);
      const current = await this.db.takes.where('[diaryId+entryId+style]').equals([guard.diaryId, guard.entryId, 'fantasy']).first();
      if (!take || current?.takeId !== guard.takeId || take.style !== 'fantasy' || take.entryId !== guard.entryId
        || take.sourceRevision !== guard.sourceRevision || entry.revision !== guard.sourceRevision
        || entry.draftRevision !== guard.draftRevision || entry.draftText !== null
        || diary.bookRevision !== guard.bookRevision || take.baseBookRevision !== diary.bookRevision) throw new StorageError('CONFLICT');
      const head = diary.latestChapterNumber ? await this.db.chapters.get([guard.diaryId, diary.latestChapterNumber]) : undefined;
      if (diary.latestChapterNumber && !head) throw new StorageError('CONFLICT');
      let memory: MemorySnapshot;
      try { memory = previewMemory(take, head?.memory ?? null, decision, crypto.randomUUID()); }
      catch (error) { if (error instanceof MemoryReviewError) throw new StorageError('CONFLICT'); throw error; }
      const chapter: Chapter = { diaryId: guard.diaryId, number: diary.latestChapterNumber + 1, entryId: guard.entryId,
        takeId: take.takeId, acceptedAt: new Date().toISOString(), memory };
      await this.db.chapters.add(chapter);
      await this.db.diaries.put({ ...diary, latestChapterNumber: chapter.number, bookRevision: diary.bookRevision + 1, updatedAt: chapter.acceptedAt });
      return chapter;
    }));
  }
  async previewCorrection(diaryId: string, entryId: string, sourceRevision: number, draftRevision: number): Promise<CorrectionGuard> {
    return this.storage(() => this.db.transaction('r', this.db.tables, async () => {
      const { diary, entry } = await this.checkedEntry(diaryId, entryId, sourceRevision, draftRevision);
      return this.correctionFor(diary, entry);
    }));
  }
  private async storage<T>(operation: () => Promise<T>): Promise<T> {
    try { return await operation(); }
    catch (error) {
      if (error instanceof StorageError) throw error;
      throw new StorageError('STORAGE_UNAVAILABLE');
    }
  }
  private workspaceKey(profile: ServerProfile, purpose: WorkspacePurpose, ownerId?: string): string {
    if (purpose === 'sample' || ownerId === undefined) return `${profile}:${purpose}`;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u.test(ownerId)) throw new StorageError('WORKSPACE_CHANGED');
    return `${profile}:${purpose}:writer:${ownerId}`;
  }
  private newDiary(profile: ServerProfile, purpose: WorkspacePurpose, ownerId?: string): Diary {
    const now = new Date().toISOString();
    return { diaryId: crypto.randomUUID(), workspaceKey: this.workspaceKey(profile, purpose, ownerId), profile, purpose,
      ...(purpose === 'personal' && ownerId ? { ownerId } : {}),
      setting: purpose === 'sample' ? DEFAULT_WORLD_SETTING : null, setupComplete: purpose === 'sample',
      latestChapterNumber: 0, bookRevision: 0, activeDraftId: null, createdAt: now, updatedAt: now };
  }
  private async seedSample(diary: Diary): Promise<Diary> {
    if (diary.purpose !== 'sample') return diary;
    const prepared = preparedSample(diary);
    await this.db.entries.bulkAdd(prepared.entries);
    await this.db.takes.bulkAdd(prepared.takes);
    await this.db.chapters.bulkAdd(prepared.chapters);
    await this.db.diaries.put(prepared.diary);
    return prepared.diary;
  }
  private async activeDiary(diaryId: string): Promise<Diary> {
    const diary = await this.db.diaries.get(diaryId);
    if (!diary) throw new StorageError('WORKSPACE_CHANGED');
    return diary;
  }
  async openWorkspace(profile: ServerProfile, purpose: WorkspacePurpose, ownerId?: string): Promise<Diary> {
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const existing = await this.db.diaries.where('workspaceKey').equals(this.workspaceKey(profile, purpose, ownerId)).first();
      if (existing) return existing;
      const diary = this.newDiary(profile, purpose, ownerId);
      await this.db.diaries.add(diary);
      return this.seedSample(diary);
    }));
  }
  async completeSetup(diaryId: string, answer: string): Promise<Diary> {
    const setting = answer.trim() || DEFAULT_WORLD_SETTING;
    if (textLength(setting) > WORLD_SETTING_LIMIT) throw new StorageError('INVALID_SETTING');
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
  async findLegacyWorkspace(profile: ServerProfile): Promise<Diary | undefined> {
    return this.storage(() => this.db.diaries.where('workspaceKey').equals(this.workspaceKey(profile, 'personal')).first());
  }
  async findPreviewWorkspace(ownerId: string): Promise<Diary | undefined> {
    return this.storage(() => this.db.transaction('r', this.db.diaries, this.db.entries, async () => {
      const source = await this.db.diaries.where('workspaceKey').equals(this.workspaceKey('mock', 'personal', ownerId)).first();
      return source && (source.setupComplete || await this.db.entries.where('diaryId').equals(source.diaryId).count()) ? source : undefined;
    }));
  }
  /** Explicit account-owned demo-to-live move. Other writers and sample workspaces are never merged. */
  async movePreviewWorkspace(ownerId: string, expectedPreviewId: string, expectedTargetId: string): Promise<Diary> {
    return this.movePersonalWorkspace('mock', 'sarvam', ownerId, ownerId, expectedPreviewId, expectedTargetId);
  }
  /** Explicit local ownership change. Never merges into a diary that has already been used. */
  async claimLegacyWorkspace(profile: ServerProfile, ownerId: string, expectedLegacyId: string, expectedTargetId: string): Promise<Diary> {
    return this.movePersonalWorkspace(profile, profile, undefined, ownerId, expectedLegacyId, expectedTargetId);
  }
  private async movePersonalWorkspace(sourceProfile: ServerProfile, targetProfile: ServerProfile, sourceOwner: string | undefined,
    ownerId: string, expectedLegacyId: string, expectedTargetId: string): Promise<Diary> {
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const source = await this.activeDiary(expectedLegacyId);
      const target = await this.activeDiary(expectedTargetId);
      if (source.workspaceKey !== this.workspaceKey(sourceProfile, 'personal', sourceOwner) || source.ownerId !== sourceOwner
        || target.workspaceKey !== this.workspaceKey(targetProfile, 'personal', ownerId) || target.ownerId !== ownerId) throw new StorageError('WORKSPACE_CHANGED');
      if (target.setupComplete || target.setting !== null || target.activeDraftId !== null || target.bookRevision !== 0 || target.latestChapterNumber !== 0
        || await this.db.entries.where('diaryId').equals(target.diaryId).count()
        || await this.db.takes.where('diaryId').equals(target.diaryId).count()
        || await this.db.chapters.where('diaryId').equals(target.diaryId).count()
        || await this.db.audio.where('diaryId').equals(target.diaryId).count()) throw new StorageError('CONFLICT');
      await this.db.diaries.delete(target.diaryId);
      const transferred = { ...source, profile: target.profile, diaryId: crypto.randomUUID(), ownerId, workspaceKey: target.workspaceKey, updatedAt: new Date().toISOString(),
        ...(sourceProfile !== targetProfile && source.recordingPreferences ? { recordingPreferences: { ...source.recordingPreferences, autoTranscribe: false } } : {}) };
      async function move<T extends { diaryId: string }, K>(table: Table<T, K>) {
        const rows = await table.where('diaryId').equals(source.diaryId).toArray();
        await table.where('diaryId').equals(source.diaryId).delete();
        await table.bulkAdd(rows.map(row => ({ ...row, diaryId: transferred.diaryId })));
      }
      await move(this.db.entries); await move(this.db.takes); await move(this.db.chapters);
      const audio = await this.db.audio.where('diaryId').equals(source.diaryId).toArray();
      await this.db.audio.where('diaryId').equals(source.diaryId).delete();
      await this.db.audio.bulkAdd(audio.map(row => { const moved = { ...row, diaryId: transferred.diaryId }; return { ...moved, cacheKey: audioCacheKey(moved) }; }));
      await this.db.diaries.delete(source.diaryId);
      await this.db.diaries.add(transferred); return transferred;
    }));
  }
  async getDiary(diaryId: string): Promise<Diary | undefined> { return this.storage(() => this.db.diaries.get(diaryId)); }
  async setPreferences(diaryId: string, patch: { recordingPreferences?: RecordingPreferences; bookArtwork?: BookArtworkId; interfaceLanguage?: 'en' | 'hi' }): Promise<Diary> {
    if (!patch || !Object.keys(patch).length || Object.keys(patch).some(key => !['recordingPreferences','bookArtwork','interfaceLanguage'].includes(key))
      || patch.recordingPreferences !== undefined && !validRecordingPreferences(patch.recordingPreferences)
      || patch.bookArtwork !== undefined && !validArtwork(patch.bookArtwork)
      || patch.interfaceLanguage !== undefined && !['en','hi'].includes(patch.interfaceLanguage)) throw new StorageError('CONFLICT');
    return this.storage(() => this.db.transaction('rw', this.db.diaries, async () => {
      const diary = await this.activeDiary(diaryId);
      const updated = { ...diary, ...patch, updatedAt: new Date().toISOString() };
      await this.db.diaries.put(updated); return updated;
    }));
  }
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
  async getTakeSnapshot(diaryId: string, takeId: string): Promise<TakeSnapshot> {
    return this.storage(() => this.db.transaction('r', this.db.diaries, this.db.entries, this.db.takes, async () => {
      const diary = await this.activeDiary(diaryId);
      const take = await this.db.takes.get([diaryId, takeId]);
      if (!take) throw new StorageError('NOT_FOUND');
      const entry = await this.db.entries.get([diaryId, take.entryId]);
      if (!entry || entry.originalText === null || entry.revision !== take.sourceRevision) throw new StorageError('NOT_FOUND');
      return { diary, entry, take, guard: { diaryId, takeId, entryId: entry.entryId, sourceRevision: entry.revision,
        draftRevision: entry.draftRevision, translationRevision: take.translationRevision ?? 0 } };
    }));
  }
  private async checkedTake(guard: TakeGuard) {
    await this.activeDiary(guard.diaryId);
    const entry = await this.db.entries.get([guard.diaryId, guard.entryId]);
    const take = await this.db.takes.get([guard.diaryId, guard.takeId]);
    if (!entry || entry.originalText === null || !take) throw new StorageError('NOT_FOUND');
    if (take.entryId !== guard.entryId || take.sourceRevision !== guard.sourceRevision
      || entry.revision !== guard.sourceRevision || entry.draftRevision !== guard.draftRevision) throw new StorageError('CONFLICT');
    return take;
  }
  private async cancellableWrite<T>(signal: AbortSignal | undefined, action: () => Promise<T>): Promise<T> {
    let transaction: Transaction | undefined;
    const abort = () => transaction?.abort();
    signal?.addEventListener('abort', abort, { once: true });
    try { return await this.db.transaction('rw', this.db.tables, async () => {
      transaction = Dexie.currentTransaction;
      if (signal?.aborted) throw new StorageError('CONFLICT');
      const result = await action();
      if (signal?.aborted) throw new StorageError('CONFLICT');
      return result;
    }); } catch (error) { if (signal?.aborted) throw new StorageError('CONFLICT'); throw error; }
    finally { signal?.removeEventListener('abort', abort); }
  }
  async saveTranslation(guard: TakeGuard, value: SavedTranslation & { provider: string; model: string }, signal?: AbortSignal): Promise<Take> {
    if (!value.text.trim() || [...value.text].length > 4000 || !value.provider || !value.model) throw new StorageError('CONFLICT');
    if (value.title !== undefined && (!value.title.trim() || [...value.title].length > 240)) throw new StorageError('CONFLICT');
    return this.storage(() => this.cancellableWrite(signal, async () => {
      const take = await this.checkedTake(guard);
      if ((take.translationRevision ?? 0) !== guard.translationRevision || value.language === take.language
        || !isLanguage(value.language)) throw new StorageError('CONFLICT');
      const updated: Take = { ...take, translation: { ...value }, translationRevision: guard.translationRevision + 1 };
      await this.db.audio.where('[diaryId+takeId]').equals([guard.diaryId, guard.takeId])
        .filter(clip => clip.language !== take.language).delete();
      await this.db.takes.put(updated);
      return updated;
    }));
  }
  async correctTranslation(guard: TakeGuard, text: string, signal?: AbortSignal, title?: string): Promise<Take> {
    const { take } = await this.getTakeSnapshot(guard.diaryId, guard.takeId);
    const previous = take.translation;
    if (!previous || !previous.provider || !previous.model) throw new StorageError('CONFLICT');
    return this.saveTranslation(guard, { ...previous, text, provider: previous.provider, model: previous.model,
      ...(title !== undefined ? { title, ...(previous.title !== undefined ? { providerTitle: previous.providerTitle ?? previous.title } : {}) } : {}),
      providerText: previous.providerText ?? previous.text, editedLocally: true }, signal);
  }
  async getNarratorPreference(diaryId: string, style: StoryStyle, language: Language): Promise<string | null> {
    return this.storage(async () => (await this.activeDiary(diaryId)).narratorPreferences?.[style]?.[language] ?? null);
  }
  async setNarratorPreference(diaryId: string, style: StoryStyle, language: Language, voiceId: string): Promise<void> {
    if (!voiceId || voiceId.length > 128 || !['fantasy', 'comedy'].includes(style) || !isLanguage(language)) throw new StorageError('CONFLICT');
    return this.storage(() => this.db.transaction('rw', this.db.diaries, async () => {
      const diary = await this.activeDiary(diaryId);
      await this.db.diaries.put({ ...diary, narratorPreferences: { ...diary.narratorPreferences,
        [style]: { ...diary.narratorPreferences?.[style], [language]: voiceId } } });
    }));
  }
  async listAudio(diaryId: string, takeId: string): Promise<AudioClip[]> {
    return this.storage(async () => {
      await this.activeDiary(diaryId);
      return this.db.audio.where('[diaryId+takeId]').equals([diaryId, takeId]).toArray();
    });
  }
  async getCachedAudio(diaryId: string, cacheKey: string): Promise<AudioClip | undefined> {
    return this.storage(async () => {
      await this.activeDiary(diaryId);
      const clip = await this.db.audio.get(cacheKey);
      return clip?.diaryId === diaryId ? clip : undefined;
    });
  }
  async touchAudio(diaryId: string, cacheKey: string): Promise<void> {
    return this.storage(() => this.db.transaction('rw', this.db.diaries, this.db.audio, async () => {
      await this.activeDiary(diaryId);
      const clip = await this.db.audio.get(cacheKey);
      if (clip?.diaryId === diaryId) await this.db.audio.update(cacheKey, { lastPlayedAt: new Date().toISOString() });
    }));
  }
  private checkAudio(take: Take, guard: TakeGuard, clip: AudioClip) {
    const translated = clip.language !== take.language;
    const text = translated ? take.translation?.language === clip.language ? take.translation.text : undefined : take.scene;
    if (clip.diaryId !== guard.diaryId || clip.takeId !== guard.takeId || text !== clip.text
      || (translated && (take.translationRevision ?? 0) !== guard.translationRevision)
      || !clip.voiceId || clip.voiceId.length > 128 || !clip.model || !clip.provider
      || clip.cacheKey !== audioCacheKey(clip) || !clip.blob || clip.blob.size !== clip.size
      || clip.size < 1 || clip.size > 5 * 1024 * 1024
      || !((clip.format === 'wav' && clip.blob.type === 'audio/wav') || (clip.format === 'mp3' && clip.blob.type === 'audio/mpeg'))) throw new StorageError('CONFLICT');
    try {
      const plan = planNarration({ text: clip.text, cues: translated ? [] : take.cues, delivery: clip.delivery, rulesVersion: clip.rulesVersion });
      if (translated && clip.delivery !== 'plain') throw new StorageError('CONFLICT');
      if (plan.delivery !== clip.delivery || plan.parts[clip.partIndex]?.finalScript !== clip.finalScript) throw new StorageError('CONFLICT');
    } catch { throw new StorageError('CONFLICT'); }
  }
  async saveAudio(guard: TakeGuard, clip: AudioClip, signal?: AbortSignal): Promise<void> {
    return this.storage(async () => {
      const write = () => this.cancellableWrite(signal, async () => {
        const take = await this.checkedTake(guard); this.checkAudio(take, guard, clip);
        if (await this.db.audio.get(clip.cacheKey)) return;
        const existing = await this.db.audio.where('diaryId').equals(guard.diaryId).toArray();
        let total = existing.reduce((sum, value) => sum + (Number.isFinite(value.size) ? value.size : 0), clip.size);
        for (const old of existing.sort((a, b) => (a.lastPlayedAt ?? '').localeCompare(b.lastPlayedAt ?? '') || a.cacheKey.localeCompare(b.cacheKey))) {
          if (total <= 20 * 1024 * 1024) break;
          await this.db.audio.delete(old.cacheKey); total -= old.size;
        }
        await this.db.audio.put(clip);
      });
      try { await write(); }
      catch (error) {
        if ((error as { name?: string })?.name !== 'QuotaExceededError' || signal?.aborted) throw error;
        // A single local storage retry after evicting old replay. Never retry a provider request.
        await this.cancellableWrite(signal, async () => {
          const take = await this.checkedTake(guard); this.checkAudio(take, guard, clip);
          const existing = await this.db.audio.where('diaryId').equals(guard.diaryId).toArray();
          let freed = 0;
          for (const old of existing.sort((a, b) => (a.lastPlayedAt ?? '').localeCompare(b.lastPlayedAt ?? '') || a.cacheKey.localeCompare(b.cacheKey))) {
            await this.db.audio.delete(old.cacheKey); freed += old.size;
            if (freed >= clip.size) break;
          }
        });
        await write();
      }
    });
  }
  async getStorySnapshot(diaryId: string, entryId: string, style: StoryStyle): Promise<StorySnapshot> {
    return this.storage(() => this.db.transaction('r', this.db.tables, async () => {
      const diary = await this.activeDiary(diaryId);
      const entry = await this.db.entries.get([diaryId, entryId]);
      if (!entry || entry.originalText === null) throw new StorageError('NOT_FOUND');
      const takes = await this.db.takes.where('[diaryId+entryId]').equals([diaryId, entryId]).toArray();
      const chapter = await this.db.chapters.where('[diaryId+entryId]').equals([diaryId, entryId]).first();
      const head = diary.latestChapterNumber ? await this.db.chapters.get([diaryId, diary.latestChapterNumber]) : undefined;
      const recentChapters: import('../../../contracts/api').RecentChapter[] = [];
      let lastSceneEnding: string | undefined;
      if (style === 'fantasy') for (let number = Math.max(1, diary.latestChapterNumber - 2); number <= diary.latestChapterNumber; number++) {
        const accepted = await this.db.chapters.get([diaryId, number]);
        const take = accepted ? await this.db.takes.get([diaryId, accepted.takeId]) : undefined;
        if (!take) throw new StorageError('CONFLICT');
        recentChapters.push(recentChapter(take));
        lastSceneEnding = sceneEnding(take.scene);
      }
      return { diary, entry, takes, memory: head?.memory ?? null, recentChapters, lastSceneEnding, accepted: Boolean(chapter), chapter: chapter ?? null,
        guard: { diaryId, entryId, sourceRevision: entry.revision, draftRevision: entry.draftRevision, style,
          bookRevision: style === 'fantasy' ? diary.bookRevision : null,
          expectedTakeId: takes.find(take => take.style === style)?.takeId ?? null } };
    }));
  }
  async commitTake(guard: StoryGuard, reviewedExcerpt: string, language: Language, result: StoryResult, signal?: AbortSignal, reviewedContext?: FantasyContext): Promise<Take> {
    const contextToCommit = reviewedContext?.requiredDetail ? structuredClone(reviewedContext) : reviewedContext;
    const story = guard.style === 'fantasy' && contextToCommit?.requiredDetail
      ? structuredClone(validateStoryForRequest(result.story, { excerpt: reviewedExcerpt, style: 'fantasy', language, context: contextToCommit }))
      : result.story;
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
        sourceRevision: guard.sourceRevision, reviewedExcerpt, ...(guard.style === 'fantasy' && contextToCommit ? { reviewedContext: structuredClone(contextToCommit) } : {}), style: guard.style, baseBookRevision: guard.bookRevision,
        language, ...story, provider: result.provider, model: result.model, translation: null };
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
    return { diary, entry };
  }
  private async correctionFor(diary: Diary, entry: Entry): Promise<CorrectionGuard> {
    const source = await this.db.chapters.where('[diaryId+entryId]').equals([diary.diaryId, entry.entryId]).first();
    const firstRemovedNumber = source?.number ?? null;
    const count = firstRemovedNumber === null ? 0 : await this.db.chapters.where('diaryId').equals(diary.diaryId).filter(chapter => chapter.number >= firstRemovedNumber).count();
    return { diaryId: diary.diaryId, entryId: entry.entryId, sourceRevision: entry.revision, draftRevision: entry.draftRevision,
      bookRevision: diary.bookRevision, firstRemovedNumber, count };
  }
  private async applyCorrection(diary: Diary, entry: Entry, confirmation?: CorrectionGuard): Promise<Diary> {
    const current = await this.correctionFor(diary, entry);
    if (confirmation && (confirmation.diaryId !== current.diaryId || confirmation.entryId !== current.entryId
      || confirmation.sourceRevision !== current.sourceRevision || confirmation.draftRevision !== current.draftRevision
      || confirmation.bookRevision !== current.bookRevision || confirmation.firstRemovedNumber !== current.firstRemovedNumber
      || confirmation.count !== current.count)) throw new StorageError('CONFLICT');
    if (!current.count) return diary;
    if (!confirmation) throw new StorageError('CHAPTER_LOCKED');
    const chapters = await this.db.chapters.where('diaryId').equals(diary.diaryId).toArray();
    const removed = chapters.filter(chapter => chapter.number >= current.firstRemovedNumber!);
    const first = removed.find(chapter => chapter.number === current.firstRemovedNumber);
    const firstTake = first && await this.db.takes.get([diary.diaryId, first.takeId]);
    if (!firstTake || firstTake.style !== 'fantasy') throw new StorageError('CONFLICT');
    // Revisions are monotonic across rollbacks; chapter numbers alone do not identify dependencies.
    const cutoff = firstTake.baseBookRevision === null ? 0 : firstTake.baseBookRevision + 1;
    const removedIds = new Set(removed.map(chapter => chapter.takeId));
    const acceptedIds = new Set(chapters.map(chapter => chapter.takeId));
    const takes = await this.db.takes.where('diaryId').equals(diary.diaryId).toArray();
    for (const take of takes) {
      if (removedIds.has(take.takeId) || (take.style === 'fantasy' && !acceptedIds.has(take.takeId)
        && (take.baseBookRevision === null || take.baseBookRevision >= cutoff))) {
        await this.db.audio.where('[diaryId+takeId]').equals([diary.diaryId, take.takeId]).delete();
        await this.db.takes.delete([diary.diaryId, take.takeId]);
      }
    }
    for (const chapter of removed) await this.db.chapters.delete([diary.diaryId, chapter.number]);
    return { ...diary, latestChapterNumber: current.firstRemovedNumber! - 1, bookRevision: diary.bookRevision + 1 };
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
  async saveEntry(diaryId: string, entryId: string, text: string, revision: number, draftRevision: number, correction?: CorrectionGuard): Promise<Entry> {
    if (!text.trim()) throw new StorageError('EMPTY_ENTRY');
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const checked = await this.checkedEntry(diaryId, entryId, revision, draftRevision);
      const entry = checked.entry;
      if (textLength(text) > DIARY_TEXT_LIMIT && entry.originalText !== text) throw new StorageError('ENTRY_TOO_LONG');
      const now = new Date().toISOString();
      const changed = entry.originalText !== text;
      const diary = changed ? await this.applyCorrection(checked.diary, entry, correction) : checked.diary;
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
  async deleteEntry(diaryId: string, entryId: string, revision: number, draftRevision?: number, correction?: CorrectionGuard): Promise<void> {
    if (draftRevision === undefined) throw new StorageError('CONFLICT');
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const checked = await this.checkedEntry(diaryId, entryId, revision, draftRevision);
      const diary = await this.applyCorrection(checked.diary, checked.entry, correction);
      await this.purgeEntryDerivatives(diaryId, entryId);
      await this.db.entries.delete([diaryId, entryId]);
      await this.db.diaries.put({ ...diary, activeDraftId: diary.activeDraftId === entryId ? null : diary.activeDraftId,
        updatedAt: new Date().toISOString() });
    }));
  }
  async resetWorkspace(profile: ServerProfile, purpose: WorkspacePurpose, expectedDiaryId: string): Promise<Diary> {
    return this.storage(() => this.db.transaction('rw', this.db.tables, async () => {
      const current = await this.db.diaries.get(expectedDiaryId);
      if (!current || current.profile !== profile || current.purpose !== purpose
        || current.workspaceKey !== this.workspaceKey(profile, purpose, current.ownerId)) throw new StorageError('WORKSPACE_CHANGED');
      for (const table of [this.db.entries, this.db.takes, this.db.chapters, this.db.audio]) {
        await table.where('diaryId').equals(expectedDiaryId).delete();
      }
      await this.db.diaries.delete(expectedDiaryId);
      const replacement = this.newDiary(profile, purpose, current.ownerId);
      await this.db.diaries.add(replacement);
      return this.seedSample(replacement);
    }));
  }
}
export const diaryRepository = new DiaryRepository();
