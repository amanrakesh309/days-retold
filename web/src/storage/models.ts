import type { Language, NarrationCue, StoryResponse, StoryStyle, ServerProfile, FantasyContext } from '../../../contracts/api';
import type { BookArtworkId, RecordingPreferences } from '../domain/preferences';

export type WorkspacePurpose = 'personal' | 'sample';
export interface Diary {
  diaryId: string;
  workspaceKey: string;
  profile: ServerProfile;
  purpose: WorkspacePurpose;
  /** Server-issued writer identity; absent on the public sample and legacy local diaries. */
  ownerId?: string;
  setting: string | null;
  setupComplete: boolean;
  latestChapterNumber: number;
  bookRevision: number;
  activeDraftId: string | null;
  sampleVersion?: number;
  createdAt: string;
  updatedAt: string;
  narratorPreferences?: Partial<Record<StoryStyle, Partial<Record<Language, string>>>>;
  recordingPreferences?: RecordingPreferences;
  bookArtwork?: BookArtworkId;
  interfaceLanguage?: 'en' | 'hi';
}
export interface Entry {
  diaryId: string;
  entryId: string;
  localDate: string;
  createdAt: string;
  updatedAt: string;
  originalText: string | null;
  draftText: string | null;
  revision: number;
  draftRevision: number;
  savedAt: string | null;
}
export interface Take {
  diaryId: string;
  takeId: string;
  entryId: string;
  sourceRevision: number;
  reviewedExcerpt: string;
  reviewedContext?: FantasyContext;
  style: StoryStyle;
  baseBookRevision: number | null;
  language: Language;
  title: string;
  scene: string;
  cues?: NarrationCue[];
  proposal: StoryResponse['proposal'];
  translation?: SavedTranslation | null;
  translationRevision?: number;
  provider: string;
  model: string;
}
export interface SavedTranslation {
  title?: string;
  text: string;
  language: Language;
  provider?: string;
  model?: string;
  editedLocally?: boolean;
  providerText?: string;
  providerTitle?: string;
  previousText?: string;
  previousTitle?: string;
  previousLanguage?: Language;
}
export interface MemorySnapshot {
  bookTitle: string;
  alias: string;
  facts: { id: string; kind: 'person' | 'place' | 'object'; name: string; fact: string }[];
  recap: string;
  thread: string | null;
  resolvedThreads?: string[];
}
export interface Chapter {
  diaryId: string;
  number: number;
  entryId: string;
  takeId: string;
  acceptedAt: string;
  memory: MemorySnapshot;
}
export interface AudioClip {
  cacheKey: string;
  diaryId: string;
  takeId: string;
  text: string;
  language: Language;
  voiceId: string;
  model: string;
  provider: string;
  format: string;
  delivery: 'plain' | 'directed';
  rulesVersion: number;
  partIndex: number;
  finalScript: string;
  blob: Blob;
  size: number;
  lastPlayedAt: string | null;
}
