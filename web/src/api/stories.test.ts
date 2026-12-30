import { afterEach, describe, expect, it, vi } from 'vitest';
import { createStory, validateStoryResponse, validateStoryRequest } from './stories';
import type { StoryRequest } from '../../../contracts/api';
import { localStoryModels } from '../../../contracts/local-story-models';
const fantasy = { title: 'A Small Light', scene: 'The traveller carried a little light into the rain.', proposal: { bookTitle: 'The Lantern Road', alias: 'The Traveller', detail: null, recap: 'A light was carried.', thread: null } };
afterEach(() => vi.unstubAllGlobals());
describe('reviewed story API boundary', () => {
  it.each(localStoryModels)('accepts only the exact reviewed local model %s without sending a model override', async selected => {
    const action = crypto.randomUUID();
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      expect(JSON.parse(init.body as string)).not.toHaveProperty('model');
      return new Response(JSON.stringify(fantasy), { headers: { 'X-Provider': 'ollama', 'X-Model': selected, 'X-Operation-Id': action } });
    });
    vi.stubGlobal('fetch', fetchMock);
    const request: StoryRequest = { excerpt: 'A fictional light.', style: 'fantasy', language: 'en-IN', context: { setting: 'A quiet road.' } };
    expect((await createStory(request, 'local', action, undefined, selected)).model).toBe(selected);
    if (selected !== 'qwen3:8b') await expect(createStory(request, 'local', action)).rejects.toMatchObject({ response: { code: 'INVALID_RESPONSE' } });
    expect(fetchMock).toHaveBeenCalledTimes(selected === 'qwen3:8b' ? 1 : 2);
  });
  it('blocks unknown local models before dispatch', async () => {
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
    await expect(createStory({ excerpt: 'A fictional day.', style: 'comedy', language: 'en-IN' }, 'local', crypto.randomUUID(), undefined, 'unknown:cloud'))
      .rejects.toMatchObject({ response: { code: 'INVALID_RESPONSE' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('sends only reviewed comedy fields with explicit mode and action headers', async () => {
    let outgoing: RequestInit | undefined;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      expect(url).toBe('/api/v1/stories'); outgoing = init;
      return new Response(JSON.stringify({ title: 'समिति', scene: 'उन्होंने गुम हुए चम्मच को खोजने के लिए एक समिति बनाई।', proposal: null }), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': '9c596c1b-917c-4e84-969c-3211658608cd' } });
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

describe('explicit named-detail requirements', () => {
  const request: StoryRequest = { excerpt: 'I chose one idea and called it the Blue Door.', style: 'fantasy', language: 'en-IN', context: { setting: 'A fictional lantern city.', requiredDetail: { kind: 'place', name: 'Blue Door' } } };
  const matching = { title: 'A Fictional Choice', scene: 'The traveller chose the Blue Door at dusk.', proposal: { bookTitle: null, alias: null, detail: { kind: 'place', name: 'Blue Door', fact: 'It was chosen at dusk.' }, recap: 'The traveller chose a door.', thread: null } };
  async function resultFor(body: unknown, input = request) {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => new Response(JSON.stringify(body), { headers: { 'X-Provider': 'fixture', 'X-Model': 'fixture-v1', 'X-Operation-Id': (init.headers as Record<string,string>)['Idempotency-Key'] } }));
    vi.stubGlobal('fetch', fetchMock);
    const result = createStory(input, 'mock', crypto.randomUUID());
    return { result, fetchMock };
  }
  it('sends only the explicit requirement and accepts a matching detail without promoting memory', async () => {
    expect(() => validateStoryRequest(request)).not.toThrow();
    const { result, fetchMock } = await resultFor(matching);
    expect((await result).story.proposal?.detail).toEqual(matching.proposal.detail);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual(request);
  });
  it.each([
    ['null detail', { ...matching, proposal: { ...matching.proposal, detail: null, recap: 'The traveller chose the Blue Door.' } }],
    ['wrong name', { ...matching, proposal: { ...matching.proposal, detail: { ...matching.proposal.detail, name: 'Red Tower' } } }],
    ['wrong kind', { ...matching, proposal: { ...matching.proposal, detail: { ...matching.proposal.detail, kind: 'object' } } }],
    ['recap only', { ...matching, scene: 'The traveller chose a doorway.', proposal: { ...matching.proposal, recap: 'The traveller chose the Blue Door.' } }],
    ['empty semantic fact', { ...matching, proposal: { ...matching.proposal, detail: { ...matching.proposal.detail, fact: '...' } } }],
  ])('rejects %s after one response without repair or another request', async (_label, response) => {
    const { result, fetchMock } = await resultFor(response);
    await expect(result).rejects.toMatchObject({ response: { code: 'STORY_REQUIREMENT_UNMET', retryable: false } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('keeps ordinary null-detail and manual identity recovery valid without a requirement', async () => {
    const legacy: StoryRequest = { ...request, context: { setting: request.context.setting } };
    const { result } = await resultFor({ ...matching, proposal: { ...matching.proposal, detail: null } }, legacy);
    expect((await result).story.proposal).toMatchObject({ bookTitle: null, alias: null, detail: null });
  });
  it('allows a selected approved detail and rejects absent, malformed or conflicting requirements before fetch', () => {
    expect(() => validateStoryRequest({ ...request, excerpt: 'A quiet fictional day.', context: { ...request.context, facts: [matching.proposal.detail] } } as StoryRequest)).not.toThrow();
    for (const context of [
      { ...request.context, requiredDetail: { kind: 'place', name: 'Missing Gate' } },
      { ...request.context, requiredDetail: { kind: 'place', name: 'Blue Door', fact: 'Not a client-authored fact.' } },
      { ...request.context, requiredDetail: null },
      { ...request.context, nameHint: 'Red Tower' },
      { ...request.context, facts: [{ kind: 'object', name: 'Blue Door', fact: 'An approved object.' }] },
    ]) expect(() => validateStoryRequest({ ...request, context } as unknown as StoryRequest)).toThrow();
    expect(() => validateStoryRequest({ excerpt: request.excerpt, style: 'comedy', language: 'en-IN', context: request.context } as unknown as StoryRequest)).toThrow();
  });
  it('preserves exact Devanagari names without case-folding or ASCII-only fact checks', async () => {
    const input: StoryRequest = { excerpt: 'मैंने इसका नाम नीला दरवाज़ा रखा।', style: 'fantasy', language: 'hi-IN', context: { setting: 'एक काल्पनिक शहर।', requiredDetail: { kind: 'place', name: 'नीला दरवाज़ा' } } };
    const { result } = await resultFor({ title: 'एक काल्पनिक चुनाव', scene: 'यात्री नीला दरवाज़ा तक पहुँचा।', proposal: { ...matching.proposal, detail: { kind: 'place', name: 'नीला दरवाज़ा', fact: 'यह शाम को खुलता है।' } } }, input);
    expect((await result).story.proposal?.detail?.name).toBe('नीला दरवाज़ा');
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
