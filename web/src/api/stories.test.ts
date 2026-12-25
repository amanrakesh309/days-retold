import { afterEach, describe, expect, it, vi } from 'vitest';
import { createStory, validateStoryResponse } from './stories';
const fantasy = { title: 'A Small Light', scene: 'The traveller carried a little light into the rain.', proposal: { bookTitle: 'The Lantern Road', alias: 'The Traveller', detail: null, recap: 'A light was carried.', thread: null } };
afterEach(() => vi.unstubAllGlobals());
describe('reviewed story API boundary', () => {
  it('sends only reviewed comedy fields with explicit mode and action headers', async () => {
    let outgoing: RequestInit | undefined;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      expect(url).toBe('/api/v1/stories'); outgoing = init;
      return new Response(JSON.stringify({ title: 'The Committee', scene: 'They formed a committee to find the missing spoon.', proposal: null }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': '9c596c1b-917c-4e84-969c-3211658608cd' } });
    });
    const result = await createStory({ excerpt: 'The spoon went missing.', style: 'comedy', language: 'hi-IN' }, 'mock', '9c596c1b-917c-4e84-969c-3211658608cd');
    expect(JSON.parse(outgoing!.body as string)).toEqual({ excerpt: 'The spoon went missing.', style: 'comedy', language: 'hi-IN' });
    expect(outgoing).toMatchObject({ method: 'POST', cache: 'no-store', credentials: 'same-origin', headers: { 'X-Expected-Mode': 'mock', 'Idempotency-Key': '9c596c1b-917c-4e84-969c-3211658608cd' } });
    expect(result.provider).toBe('fixture');
  });
  it('rejects invalid core prose and markup while retaining prose with malformed optional cues', () => {
    expect(validateStoryResponse({ ...fantasy, cues: [{ sentence: 900, emotion: 'whisper', soundAfter: null }] }, 'fantasy')).toEqual({ ...fantasy, cues: [] });
    expect(() => validateStoryResponse({ ...fantasy, scene: '<whisper>A quiet scene.' }, 'fantasy')).toThrow();
    expect(() => validateStoryResponse({ ...fantasy, proposal: { ...fantasy.proposal, hidden: 'do not accept' } }, 'fantasy')).toThrow();
    expect(() => validateStoryResponse(fantasy, 'comedy')).toThrow();
  });
  it('rejects missing provider metadata and never retries invalid responses', async () => {
    let requests = 0;
    vi.stubGlobal('fetch', async () => { requests++; return new Response(JSON.stringify(fantasy)); });
    await expect(createStory({ excerpt: 'A light.', style: 'fantasy', language: 'en-IN', context: { setting: 'A quiet road.' } }, 'local', crypto.randomUUID())).rejects.toMatchObject({ response: { code: 'INVALID_RESPONSE' } });
    expect(requests).toBe(1);
  });
});

describe('story response safety and bounded waiting', () => {
  it('rejects incomplete markup and unpaired UTF-16 surrogate text', () => {
    expect(() => validateStoryResponse({ ...fantasy, scene: '<whisper unfinished' }, 'fantasy')).toThrow();
    expect(() => validateStoryResponse({ ...fantasy, scene: 'An unfinished \uD83D' }, 'fantasy')).toThrow();
  });
  it('aborts an unresponsive request after sixty seconds without retrying', async () => {
    vi.useFakeTimers(); let requests = 0;
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => { requests++; return new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))); });
    const pending = createStory({ excerpt: 'A light.', style: 'comedy', language: 'en-IN' }, 'mock', crypto.randomUUID());
    const failed = expect(pending).rejects.toMatchObject({ response: { code: 'STORY_TIMEOUT' } });
    await vi.advanceTimersByTimeAsync(60000); await failed; expect(requests).toBe(1); vi.useRealTimers();
  });
});

describe('bracketed generated directions', () => {
  it('rejects emotion tokens in every clean text field', () => {
    expect(() => validateStoryResponse({ ...fantasy, scene: '[whisper] A quiet scene.' }, 'fantasy')).toThrow();
    expect(() => validateStoryResponse({ ...fantasy, proposal: { ...fantasy.proposal, recap: '[shout] A lamp was lit.' } }, 'fantasy')).toThrow();
  });
});
