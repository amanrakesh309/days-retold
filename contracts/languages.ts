import type { Language, SpeechLanguage } from './api';

/** Reviewed Sarvam model coverage, 28 December 2026. Keep service sets distinct. */
export const storyLanguages: readonly Language[] = ['en-IN', 'hi-IN', 'bn-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN'];
export const speechLanguages: readonly SpeechLanguage[] = [...storyLanguages, 'as-IN', 'brx-IN', 'doi-IN', 'kok-IN', 'ks-IN', 'mai-IN', 'mni-IN', 'ne-IN', 'sa-IN', 'sat-IN', 'sd-IN', 'ur-IN'];
export const languageNames: Record<SpeechLanguage, string> = {
  'en-IN': 'English', 'hi-IN': 'Hindi', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada',
  'ml-IN': 'Malayalam', 'mr-IN': 'Marathi', 'od-IN': 'Odia', 'pa-IN': 'Punjabi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu',
  'as-IN': 'Assamese', 'brx-IN': 'Bodo', 'doi-IN': 'Dogri', 'kok-IN': 'Konkani', 'ks-IN': 'Kashmiri',
  'mai-IN': 'Maithili', 'mni-IN': 'Manipuri', 'ne-IN': 'Nepali', 'sa-IN': 'Sanskrit', 'sat-IN': 'Santali', 'sd-IN': 'Sindhi', 'ur-IN': 'Urdu',
};
export function isLanguage(value: unknown): value is Language { return typeof value === 'string' && (storyLanguages as readonly string[]).includes(value); }
export function isSpeechLanguage(value: unknown): value is SpeechLanguage { return typeof value === 'string' && (speechLanguages as readonly string[]).includes(value); }
export function htmlLanguage(language: Language): string { return language === 'od-IN' ? 'or' : language.split('-')[0]; }
export function nativeTitle(title: string, language: Language, names: readonly (string | undefined)[] = []): boolean {
  if (language === 'en-IN' || names.includes(title.trim())) return true;
  const scripts: Record<Exclude<Language, 'en-IN'>, string> = { 'hi-IN': 'Devanagari', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam', 'mr-IN': 'Devanagari', 'od-IN': 'Oriya', 'pa-IN': 'Gurmukhi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu' };
  const script = new RegExp(`\\p{Script=${scripts[language]}}`, 'u');
  return [...title].some(letter => /\p{L}/u.test(letter) && script.test(letter));
}
