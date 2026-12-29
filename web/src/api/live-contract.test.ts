import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCapabilities } from './client';
import { createStory } from './stories';
import { transcribeRecording } from './transcriptions';
import { translateScene } from './translations';
import { requestNarration } from './narrations';
import type { RuntimeMode } from '../../../contracts/api';

const action = '8eceb448-a8ec-40c3-9549-fcc9cc42c78e';
const live = 'sarvam' as RuntimeMode;
const capabilities = {
  schemaVersion: 1, serverProfile: 'sarvam', mode: 'sarvam', allowedOperations: ['stories', 'transcriptions', 'translations', 'narrations'], languages: ['en-IN', 'hi-IN'], csrfToken: 'fictional-live-session',
  access: { operatorLoginAvailable: true, authenticated: true }, story: { provider: 'sarvam', model: 'sarvam-105b', available: true },
  narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', provider: 'sarvam', fixtureAvailable: false, paidAvailable: true, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: 'mp3', maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } },
};
const story = { excerpt: 'A fictional light.', style: 'comedy', language: 'en-IN' } as const;
const translation = { text: 'A fictional light.', sourceLanguage: 'en-IN', targetLanguage: 'hi-IN' } as const;
const narration = { playbackId: action, partIndex: 0, partCount: 1, language: 'en-IN', voiceId: 'fictional-verified', delivery: 'plain', text: 'A fictional light.', emotion: null, soundAfter: null, rulesVersion: 1 } as const;
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('prepared live application contract using synthetic transports only', () => {
  it('accepts a transcription-only writer allowance without implying operator access', async () => {
    const writer = { ...capabilities, allowedOperations: ['transcriptions'], access: { operatorLoginAvailable: false, authenticated: false },
      story: { provider: 'disabled', model: 'sarvam-105b', available: false }, narration: { ...capabilities.narration, paidAvailable: false } };
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(writer)));
    const result = await getCapabilities();
    expect(result.mode).toBe('sarvam'); expect(result.allowedOperations).toEqual(['transcriptions']); expect(result.access?.authenticated).toBe(false);
    for (const allowedOperations of [['stories'], ['transcriptions', 'stories'], ['translations']]) {
      vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ ...writer, allowedOperations })));
      await expect(getCapabilities()).rejects.toMatchObject({ response: { code: 'INVALID_RESPONSE' } });
    }
  });
  it('accepts explicitly live session capabilities without enabling from the profile alone', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(capabilities)));
    expect((await getCapabilities()).mode).toBe('sarvam');
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ ...capabilities, mode: 'restricted', allowedOperations: [], story: { provider: 'disabled', model: 'sarvam-105b', available: false } })));
    expect((await getCapabilities()).allowedOperations).toEqual([]);
  });

  it('admits only the fixed live story model with the reviewed operation metadata', async () => {
    const body = { title: 'A Small Light', scene: 'The writer waited beside a fictional light.', proposal: null };
    let count = 0;
    vi.stubGlobal('fetch', async () => { count++; return new Response(JSON.stringify(body), { headers: { 'X-Provider': 'sarvam', 'X-Model': 'sarvam-105b', 'X-Operation-Id': action } }); });
    expect((await createStory(story, live, action)).provider).toBe('sarvam');
    await expect(createStory(story, 'mock', action)).rejects.toMatchObject({ response: { code: 'INVALID_RESPONSE' } });
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { headers: { 'X-Provider': 'sarvam', 'X-Model': 'other-model', 'X-Operation-Id': action } }));
    await expect(createStory(story, live, action)).rejects.toMatchObject({ response: { code: 'INVALID_RESPONSE' } });
    expect(count).toBe(2);
  });

  it('admits Saaras and Mayura metadata only in explicitly live mode', async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(JSON.stringify(url.includes('transcriptions') ? { transcript: 'A fictional transcript.', detectedLanguage: 'en-IN' } : { text: 'एक काल्पनिक रोशनी।' }), { headers: { 'X-Provider': 'sarvam', 'X-Model': url.includes('transcriptions') ? 'saaras:v4' : 'mayura:v1', 'X-Operation-Id': action } }));
    const wav = new Blob([new Uint8Array(46)], { type: 'audio/wav' });
    expect((await transcribeRecording(wav, 'codemix', live, action)).model).toBe('saaras:v4');
    expect((await translateScene(translation, live, action)).model).toBe('mayura:v1');
    await expect(transcribeRecording(wav, 'codemix', 'mock', action)).rejects.toMatchObject({ response: { code: 'INVALID_RESPONSE' } });
    await expect(translateScene(translation, 'mock', action)).rejects.toMatchObject({ response: { code: 'INVALID_TRANSLATION_RESPONSE' } });
  });

  it('admits only matching live narration metadata and still validates the audio bytes', async () => {
    vi.stubGlobal('AudioContext', class { async decodeAudioData() { return { duration: 1, numberOfChannels: 1 }; } async close() {} });
    let model = 'bulbul:v4-pro'; let count = 0;
    vi.stubGlobal('fetch', async () => { count++; return new Response(new Uint8Array([73, 68, 51, 0]), { headers: { 'Content-Type': 'audio/mpeg', 'X-Provider': 'sarvam', 'X-Model': model, 'X-Operation-Id': action } }); });
    const expected = { provider: 'sarvam', model: 'bulbul:v4-pro', format: 'mp3' };
    expect((await requestNarration(narration, live, action, expected)).provider).toBe('sarvam');
    model = 'other-model'; await expect(requestNarration(narration, live, action, expected)).rejects.toThrow();
    await expect(requestNarration(narration, 'mock', action, expected)).rejects.toThrow();
    expect(count).toBe(2);
  });

  it('bounds live story waiting to thirty seconds with no automatic retry', async () => {
    vi.useFakeTimers(); let requests = 0;
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => { requests++; return new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))); });
    const result = createStory(story, live, action).catch(error => error);
    await vi.advanceTimersByTimeAsync(30000);
    expect(await Promise.race([result, Promise.resolve('still pending')])).toMatchObject({ response: { code: 'STORY_TIMEOUT' } });
    expect(requests).toBe(1);
  });
});
