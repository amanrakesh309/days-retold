import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestNarration } from './narrations';
const request = { playbackId: '0d2bfe78-3c7c-4854-bbdb-cb95e4c34238', partIndex: 0, partCount: 1, language: 'en-IN', voiceId: 'test-approved-voice', delivery: 'plain', text: 'The traveller waited.', emotion: null, soundAfter: null, rulesVersion: 1 } as const;
const action = '9c596c1b-917c-4e84-969c-3211658608cd';
afterEach(() => vi.unstubAllGlobals());
describe('prepared narration fixture boundary', () => {
  it('never dispatches paid, restricted, oversized or marked-up requests', async () => {
    let requests = 0; vi.stubGlobal('fetch', async () => { requests++; throw new Error('Must remain closed'); });
    await expect(requestNarration(request, 'restricted', action, { provider: 'fixture', model: 'test', format: 'wav' })).rejects.toThrow();
    await expect(requestNarration(request, 'mock', action, { provider: 'sarvam', model: 'bulbul:v4-pro', format: 'mp3' })).rejects.toThrow();
    await expect(requestNarration({ ...request, text: '<whisper>injected' }, 'mock', action, { provider: 'fixture', model: 'test', format: 'wav' })).rejects.toThrow();
    await expect(requestNarration({ ...request, text: 'x'.repeat(501) }, 'mock', action, { provider: 'fixture', model: 'test', format: 'wav' })).rejects.toThrow();
    expect(requests).toBe(0);
  });
  it('preserves an honest unavailable response without retrying', async () => {
    let count = 0; vi.stubGlobal('fetch', async () => { count++; return new Response('{}', { status: 503 }); });
    await expect(requestNarration(request, 'mock', action, { provider: 'fixture', model: 'test', format: 'wav' })).rejects.toMatchObject({ response: { code: 'NARRATION_UNAVAILABLE' } });
    expect(count).toBe(1);
  });
  it('rejects mismatched metadata and renamed text rather than returning a playable clip', async () => {
    let count = 0; const sent: RequestInit[] = [];
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => { count++; sent.push(init); return new Response('not audio', { headers: { 'X-Provider': 'fixture', 'X-Model': count === 1 ? 'wrong-model' : 'test', 'X-Operation-Id': action, 'Content-Type': 'audio/wav' } }); });
    await expect(requestNarration(request, 'mock', action, { provider: 'fixture', model: 'test', format: 'wav' })).rejects.toThrow();
    await expect(requestNarration(request, 'mock', action, { provider: 'fixture', model: 'test', format: 'wav' })).rejects.toThrow();
    expect(count).toBe(2); expect(JSON.parse(sent[0].body as string)).toEqual(request);
    expect(sent[0]).toMatchObject({ headers: { 'X-Expected-Mode': 'mock', 'Idempotency-Key': action }, cache: 'no-store' });
  });
});
