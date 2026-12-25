import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCapabilities } from './client';
import { createStory } from './stories';
import { transcribeRecording } from './transcriptions';
import { translateScene } from './translations';
import { requestNarration } from './narrations';

const action = '8eceb448-a8ec-40c3-9549-fcc9cc42c78e';
const capabilities = {
  schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: ['stories', 'transcriptions', 'translations'], languages: ['en-IN', 'hi-IN'], csrfToken: 'fictional-session-token',
  access: { operatorLoginAvailable: false, authenticated: false },
  story: { provider: 'fixture', model: 'fixture-v1', available: true },
  narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', paidAvailable: false, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } },
};
const story = { excerpt: 'A fictional paper boat waited.', style: 'comedy', language: 'en-IN' } as const;
const translation = { text: 'A fictional paper boat waited.', sourceLanguage: 'en-IN', targetLanguage: 'hi-IN' } as const;
const narration = { playbackId: action, partIndex: 0, partCount: 1, language: 'en-IN', voiceId: 'test-approved-voice', delivery: 'plain', text: 'A fictional paper boat waited.', emotion: null, soundAfter: null, rulesVersion: 1 } as const;
const operations = {
  story: () => createStory(story, 'mock', action),
  transcription: () => transcribeRecording(new Blob([new Uint8Array(46)], { type: 'audio/wav' }), 'codemix', 'mock', action),
  translation: () => translateScene(translation, 'mock', action),
  narration: () => requestNarration(narration, 'mock', action, { provider: 'fixture', model: 'test', format: 'wav' }),
};

afterEach(() => vi.unstubAllGlobals());

describe('session-bound processing requests', () => {
  it.each(Object.keys(operations) as (keyof typeof operations)[])('sends the reviewed session token on %s without fetching or retrying content', async operation => {
    const sent: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      sent.push({ url, init });
      if (url === '/api/v1/capabilities') return new Response(JSON.stringify(capabilities));
      return new Response(JSON.stringify({ code: 'CSRF_INVALID', message: 'Session changed.', retryable: false, operationId: action }), { status: 403 });
    });
    await getCapabilities();
    await expect(operations[operation]()).rejects.toMatchObject({ status: 403, response: { retryable: false }, message: expect.stringMatching(/refresh.*review/i) });
    expect(sent).toHaveLength(2);
    expect(new Headers(sent[1].init?.headers).get('X-CSRF-TOKEN')).toBe('fictional-session-token');
    expect(sent.filter(item => item.init?.method === 'POST')).toHaveLength(1);
  });

  it('rejects malformed access metadata before a login option can be enabled', async () => {
    for (const access of [{ operatorLoginAvailable: 'yes', authenticated: false }, { operatorLoginAvailable: true }, null]) {
      vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ ...capabilities, access })));
      await expect(getCapabilities()).rejects.toMatchObject({ status: 502 });
    }
  });
});
