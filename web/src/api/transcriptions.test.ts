import { afterEach, describe, expect, it, vi } from 'vitest';
import { transcribeRecording } from './transcriptions';
const id = 'bd7dbd43-226a-4772-a4fb-81906c6a1bab';
const recording = () => new Blob([new Uint8Array(46)], { type: 'audio/wav' });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe('consented fixture transcription boundary', () => {
  it('sends only the consented WAV and mode with explicit action metadata', async () => {
    const wav = recording(); let sent: RequestInit | undefined;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      expect(url).toBe('/api/v1/transcriptions?mode=codemix'); sent = init;
      return new Response(JSON.stringify({ transcript: 'Do pass hue. Teesra abhi fix nahi hua.', detectedLanguage: null }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': id } });
    });
    expect(await transcribeRecording(wav, 'codemix', 'mock', id)).toEqual({ transcript: 'Do pass hue. Teesra abhi fix nahi hua.', detectedLanguage: null, provider: 'fixture', model: 'fixture-v1', operationId: id });
    expect(sent!.body).toBe(wav);
    expect(sent).toMatchObject({ method: 'POST', cache: 'no-store', credentials: 'same-origin', headers: { 'Content-Type': 'audio/wav', 'X-Expected-Mode': 'mock', 'Idempotency-Key': id } });
  });
  it.each([
    { response: { transcript: 'An invalid \uD83D', detectedLanguage: null }, headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': id } },
    { response: { transcript: 'A fictional transcript.', detectedLanguage: null, hidden: 'unknown' }, headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': id } },
    { response: { transcript: 'A fictional transcript.', detectedLanguage: null }, headers: { 'X-Provider': 'live', 'X-Model': 'fixture-v1', 'X-Operation-Id': id } },
    { response: { transcript: 'A fictional transcript.', detectedLanguage: null }, headers: { 'X-Provider': 'fixture', 'X-Model': 'different-model', 'X-Operation-Id': id } },
    { response: { transcript: 'A fictional transcript.', detectedLanguage: null }, headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': 'different-action' } },
    { response: { transcript: 'A fictional transcript.', detectedLanguage: 'unknown' }, headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': id } },
    { response: { transcript: '  ', detectedLanguage: null }, headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': id } },
  ])('rejects mismatched provenance or malformed responses without retry', async ({ response, headers }) => {
    let requests = 0;
    vi.stubGlobal('fetch', async () => { requests++; return new Response(JSON.stringify(response), { headers }); });
    await expect(transcribeRecording(recording(), 'transcribe', 'mock', id)).rejects.toMatchObject({ response: { code: 'INVALID_RESPONSE' } });
    expect(requests).toBe(1);
  });
  it('preserves literal control-like words in a transcript as editable writer text', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ transcript: '<whisper> is literal. [SIGH] is literal too.', detectedLanguage: 'en-IN' }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': id } }));
    expect((await transcribeRecording(recording(), 'transcribe', 'mock', id)).transcript).toBe('<whisper> is literal. [SIGH] is literal too.');
  });
  it('blocks oversized or compressed uploads and restricted mode before transport', async () => {
    let requests = 0; vi.stubGlobal('fetch', async () => { requests++; return new Response(); });
    for (const wav of [new Blob([new Uint8Array(960045)], { type: 'audio/wav' }), new Blob([new Uint8Array(46)], { type: 'audio/webm' })]) {
      await expect(transcribeRecording(wav, 'codemix', 'mock', id)).rejects.toMatchObject({ response: { code: 'INVALID_TRANSCRIPTION_REQUEST' } });
    }
    await expect(transcribeRecording(recording(), 'codemix', 'restricted', id)).rejects.toMatchObject({ response: { code: 'INVALID_TRANSCRIPTION_REQUEST' } });
    expect(requests).toBe(0);
  });
  it('times out once after twenty seconds and aborts the transport', async () => {
    vi.useFakeTimers(); let requests = 0;
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => { requests++; return new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))); });
    const pending = transcribeRecording(recording(), 'codemix', 'local', id).catch(error => error);
    await vi.advanceTimersByTimeAsync(20000); expect(await pending).toMatchObject({ response: { code: 'TRANSCRIPTION_TIMEOUT' } }); expect(requests).toBe(1);
  });
});
