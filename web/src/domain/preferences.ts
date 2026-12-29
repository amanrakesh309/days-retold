import type { SpeechLanguage } from '../../../contracts/api';
import { isSpeechLanguage } from '../../../contracts/languages';

export type BookArtworkId = 'doors' | 'kites' | 'quiet';
export interface RecordingPreferences { languageCode: SpeechLanguage | 'unknown'; mode: 'codemix' | 'transcribe'; autoTranscribe: boolean }
export const defaultRecordingPreferences: RecordingPreferences = { languageCode: 'unknown', mode: 'codemix', autoTranscribe: false };
export function validRecordingPreferences(value: RecordingPreferences): boolean {
  return Boolean(value && Object.keys(value).length === 3 && (value.languageCode === 'unknown' || isSpeechLanguage(value.languageCode))
    && ['codemix', 'transcribe'].includes(value.mode) && typeof value.autoTranscribe === 'boolean');
}
export function validArtwork(value: unknown): value is BookArtworkId { return ['doors', 'kites', 'quiet'].includes(value as string); }
