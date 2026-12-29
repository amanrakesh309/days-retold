import { afterEach, expect, it, vi } from 'vitest';
import { transcribeRecording } from './transcriptions';
import { translateScene } from './translations';
import { storyLanguages, speechLanguages, nativeTitle } from '../../../contracts/languages';
const id = '60c6910c-033a-4389-8b15-9de865847d51';
afterEach(() => vi.unstubAllGlobals());
it('sends an exact speech-language hint and accepts a speech-only detected language', async () => {
  const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ transcript: 'یہ ایک فرضی ٹیسٹ ہے۔', detectedLanguage: 'ur-IN' }), { headers: { 'X-Provider': 'sarvam', 'X-Model': 'saaras:v4', 'X-Operation-Id': id } })); vi.stubGlobal('fetch', fetch);
  const result = await transcribeRecording(new Blob([new Uint8Array(46)], { type: 'audio/wav' }), 'codemix', 'sarvam', id, undefined, 'ur-IN');
  expect(result.detectedLanguage).toBe('ur-IN'); expect(fetch.mock.calls[0][0]).toBe('/api/v1/transcriptions?mode=codemix&language=ur-IN'); expect(fetch).toHaveBeenCalledTimes(1);
});
it('rejects unsupported speech hints before upload', async () => {
  const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
  await expect(transcribeRecording(new Blob([new Uint8Array(46)], { type: 'audio/wav' }), 'codemix', 'sarvam', id, undefined, 'fr-FR' as 'ta-IN')).rejects.toMatchObject({ status: 422 }); expect(fetch).not.toHaveBeenCalled();
});
it('translates both title and scene into Tamil and preserves Blue Door exactly', async () => {
  const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ title: 'Blue Door அருகில்', text: 'கற்பனைப் பயணி Blue Door அருகில் காத்திருந்தார்.' }), { headers: { 'X-Provider': 'sarvam', 'X-Model': 'mayura:v1', 'X-Operation-Id': id } })); vi.stubGlobal('fetch', fetch);
  const request = { title: 'At Blue Door', text: 'The fictional traveller waited at Blue Door.', sourceLanguage: 'en-IN' as const, targetLanguage: 'ta-IN' as const, preserveNames: ['Blue Door'] };
  expect(await translateScene(request, 'sarvam', id)).toMatchObject({ title: 'Blue Door அருகில்', text: 'கற்பனைப் பயணி Blue Door அருகில் காத்திருந்தார்.' });
  expect(JSON.parse(fetch.mock.calls[0][1]!.body as string)).toEqual(request);
});
it('rejects untranslated generic titles and separates speech-only languages from story support', async () => {
  expect(speechLanguages).toHaveLength(23); expect(storyLanguages).toHaveLength(11); expect(speechLanguages).toContain('ur-IN'); expect(storyLanguages).not.toContain('ur-IN');
  expect(nativeTitle('Blue Door அருகில்', 'ta-IN', ['Blue Door'])).toBe(true); expect(nativeTitle('The Quiet Path', 'ta-IN')).toBe(false);
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ title: 'The Quiet Path', text: 'கற்பனைப் பயணி காத்திருந்தார்.' }), { headers: { 'X-Provider': 'sarvam', 'X-Model': 'mayura:v1', 'X-Operation-Id': id } }));
  await expect(translateScene({ title: 'The Quiet Path', text: 'A fictional traveller waited.', sourceLanguage: 'en-IN', targetLanguage: 'ta-IN' }, 'sarvam', id)).rejects.toMatchObject({ response: { code: 'INVALID_TRANSLATION_RESPONSE' } });
});
