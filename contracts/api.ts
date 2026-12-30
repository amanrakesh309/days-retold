/** Application contracts, revision 1. No provider credentials or diary storage API. */
export type ServerProfile = 'mock' | 'local' | 'sarvam';
export type RuntimeMode = 'mock' | 'local' | 'sarvam' | 'restricted';
export type Language = 'en-IN' | 'hi-IN' | 'bn-IN' | 'gu-IN' | 'kn-IN' | 'ml-IN' | 'mr-IN' | 'od-IN' | 'pa-IN' | 'ta-IN' | 'te-IN';
export type SpeechLanguage = Language | 'as-IN' | 'brx-IN' | 'doi-IN' | 'kok-IN' | 'ks-IN' | 'mai-IN' | 'mni-IN' | 'ne-IN' | 'sa-IN' | 'sat-IN' | 'sd-IN' | 'ur-IN';
export type StoryStyle = 'fantasy' | 'comedy';
export type Delivery = 'plain' | 'directed';
export type Emotion = 'happy' | 'sad' | 'angry' | 'fear' | 'confused' | 'lust' | 'whisper' | 'shout';
export type Sound = 'LAUGH' | 'CRY' | 'SIGH' | 'COUGH';

export interface ApiError {
  code: string;
  message: string;
  retryable: boolean;
  operationId: string;
}

export interface Capabilities {
  schemaVersion: 1;
  serverProfile: ServerProfile;
  mode: RuntimeMode;
  allowedOperations: string[];
  languages: Language[];
  languageSupport?: { stories: Language[]; transcriptions: SpeechLanguage[]; translations: Language[]; narrations: Language[] };
  csrfToken: string | null;
  access?: { operatorLoginAvailable: boolean; authenticated: boolean; displayName?: string | null };
  story: {
    provider: 'fixture' | 'ollama' | 'sarvam' | 'disabled';
    model: string;
    available: boolean;
  };
  narration: {
    capabilitiesVersion: 1;
    model: string;
    provider?: 'fixture' | 'disabled' | 'sarvam';
    fixtureAvailable?: boolean;
    paidAvailable: boolean;
    cachedReplayAvailable: boolean;
    directionEnabled: boolean;
    rulesVersion: 1;
    codec: string | null;
    maxPartCharacters: 500;
    maxParts: 8;
    voices: { id: string; label: string; language: Language }[];
    defaults: { fantasy: string | null; comedy: string | null };
  };
}

export interface Fact {
  kind: 'person' | 'place' | 'object';
  name: string;
  fact: string;
}

/** An explicitly reviewed name/kind to require in this response, never approved memory. */
export type RequiredDetail = Pick<Fact, 'kind' | 'name'>;

/** Bounded excerpts from accepted chapters, never rejected takes or full diary history. */
export interface RecentChapter { title: string; opening: string }

export interface FantasyContext {
  setting: string;
  alias?: string;
  facts?: Fact[];
  recap?: string;
  thread?: string;
  nameHint?: string;
  requiredDetail?: RequiredDetail;
  recentChapters?: RecentChapter[];
  resolvedThreads?: string[];
  /** At most 160 code points from the last accepted scene, visibly reviewed and removable. */
  lastSceneEnding?: string;
}

export type StoryRequest =
  | { excerpt: string; style: 'fantasy'; language: Language; context: FantasyContext }
  | { excerpt: string; style: 'comedy'; language: Language; context?: never };

export interface NarrationCue {
  sentence: number;
  emotion: Emotion | null;
  soundAfter: Sound | null;
}

export interface StoryResponse {
  title: string;
  scene: string;
  cues?: NarrationCue[];
  proposal: {
    bookTitle: string | null;
    alias: string | null;
    detail: Fact | null;
    recap: string;
    thread: string | null;
    resolvesPreviousThread?: boolean;
  } | null;
}

export interface TranscriptionResponse {
  transcript: string;
  detectedLanguage: SpeechLanguage | null;
}

export interface TranslationRequest {
  title?: string;
  text: string;
  sourceLanguage: Language;
  targetLanguage: Language;
  preserveNames?: string[];
}

export interface TranslationResponse { text: string; title?: string }

/** One part only; the complete planner and dispatch pipeline begin in later phases. */
export interface NarrationRequest {
  playbackId: string;
  partIndex: number;
  partCount: number;
  language: Language;
  voiceId: string;
  delivery: Delivery;
  text: string;
  emotion: Emotion | null;
  soundAfter: Sound | null;
  rulesVersion: 1;
}
