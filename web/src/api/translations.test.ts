import { afterEach, describe, expect, it, vi } from 'vitest';
import { translateScene } from './translations';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const action = '9c596c1b-917c-4e84-969c-3211658608cd';
const request = { text: 'The writer did not send the proposal.', sourceLanguage: 'en-IN', targetLanguage: 'hi-IN' } as const;
describe('reviewed scene translation boundary', () => {
  it('sends only the scene and language pair with explicit mode and provenance', async () => {
    let sent: RequestInit | undefined;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      expect(url).toBe('/api/v1/translations'); sent = init;
      return new Response(JSON.stringify({ text: 'लेखक ने प्रस्ताव नहीं भेजा।' }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': action } });
    });
    expect(await translateScene(request, 'mock', action)).toEqual({ text: 'लेखक ने प्रस्ताव नहीं भेजा।', provider: 'fixture', model: 'fixture-v1', operationId: action });
    expect(JSON.parse(sent!.body as string)).toEqual({ text: 'The writer did not send the proposal.', sourceLanguage: 'en-IN', targetLanguage: 'hi-IN' });
    expect(sent).toMatchObject({ method: 'POST', cache: 'no-store', credentials: 'same-origin', headers: { 'X-Expected-Mode': 'mock', 'Idempotency-Key': action } });
  });
  it('rejects malformed, oversized or marked-up results and never retries', async () => {
    let calls = 0;
    for (const value of [{ text: '<whisper>वह रुकी।' }, { text: '[whisper]वह रुकी।' }, { text: 'x'.repeat(4001) }, { text: 'valid', original: 'hidden' }, { text: '\uD800' }]) {
      vi.stubGlobal('fetch', async () => { calls++; return new Response(JSON.stringify(value), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': action } }); });
      await expect(translateScene(request, 'local', action)).rejects.toMatchObject({ response: { code: 'INVALID_TRANSLATION_RESPONSE' } });
    }
    expect(calls).toBe(5);
  });
  it('keeps a valid expanded translation readable beyond the source input limit', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ text: 'क'.repeat(1200) }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': action } }));
    expect((await translateScene(request, 'mock', action)).text).toHaveLength(1200);
  });
  it('rejects unrelated metadata and keeps an unavailable fixture safe', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ text: 'वह रुकी।' }), { headers: { 'X-Provider': 'sarvam', 'X-Model': 'mayura:v1', 'X-Operation-Id': action } }));
    await expect(translateScene(request, 'mock', action)).rejects.toMatchObject({ response: { code: 'INVALID_TRANSLATION_RESPONSE' } });
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ code: 'FIXTURE_UNAVAILABLE', message: 'No matching translation example is available.', retryable: false, operationId: action }), { status: 503 }));
    await expect(translateScene(request, 'mock', action)).rejects.toMatchObject({ response: { code: 'FIXTURE_UNAVAILABLE' } });
  });
  it('bounds a stalled request to twenty seconds without retrying', async () => {
    vi.useFakeTimers(); let calls = 0;
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => { calls++; return new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')))); });
    const pending = translateScene(request, 'mock', action);
    const observed = pending.then(() => null, error => error);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await observed).toMatchObject({ status: 504, response: { code: 'TRANSLATION_TIMEOUT' } });
    expect(calls).toBe(1);
  });
});
