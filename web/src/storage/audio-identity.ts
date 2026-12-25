import type { AudioClip } from './models';

export type AudioIdentity = Omit<AudioClip, 'cacheKey' | 'blob' | 'size' | 'lastPlayedAt'>;

/** Browser-local identity only. Never put this key or its text in a request URL or log. */
export function audioCacheKey(value: AudioIdentity): string {
  return JSON.stringify(['narration-v1', value.diaryId, value.takeId, value.text, value.language,
    value.provider, value.model, value.voiceId, value.format, value.delivery, value.rulesVersion,
    value.partIndex, value.finalScript]);
}
