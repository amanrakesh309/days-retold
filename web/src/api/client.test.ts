import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError, getCapabilities } from './client';

const capabilities = {
  schemaVersion: 1, serverProfile: 'mock', mode: 'mock', allowedOperations: [], languages: ['en-IN', 'hi-IN'], csrfToken: null,
  story: { provider: 'fixture', model: 'fixture-v1', available: false },
  narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', paidAvailable: false, cachedReplayAvailable: false,
    directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } },
};

afterEach(() => vi.unstubAllGlobals());

describe('capabilities API boundary', () => {
  it('uses a cancellable same-origin GET without caching or diary payload', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(capabilities), { headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetcher);
    const controller = new AbortController();
    await getCapabilities(controller.signal);
    expect(fetcher).toHaveBeenCalledWith('/api/v1/capabilities', {
      method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
    });
  });

  it('maps server errors without exposing an HTML response or stack', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>private trace</html>', { status: 503 })));
    await expect(getCapabilities()).rejects.toMatchObject({ status: 503, message: 'The service is unavailable. Please try again later.' });
  });

  it('preserves safe typed errors and rejects unsupported capability versions', async () => {
    const response = { code: 'UNAVAILABLE', message: 'Please try again later.', retryable: true, operationId: 'fictional-operation' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(response), { status: 503 })));
    await expect(getCapabilities()).rejects.toMatchObject({ response });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ schemaVersion: 2 }))));
    await expect(getCapabilities()).rejects.toBeInstanceOf(ApiRequestError);
  });

  it('rejects incomplete capability payloads rather than assuming services are available', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ schemaVersion: 1 }))));
    await expect(getCapabilities()).rejects.toMatchObject({ status: 502, response: { code: 'INVALID_RESPONSE' } });
  });

  it('accepts explicitly identified fixture narration without labelling it as Pro', async () => {
    const fixture = { ...capabilities, narration: { ...capabilities.narration, model: 'approved-recording-v1', provider: 'fixture', fixtureAvailable: false, cachedReplayAvailable: true } };
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(fixture)));
    expect((await getCapabilities()).narration.model).toBe('approved-recording-v1');
  });

  it('rejects malformed optional narration metadata before enabling any action', async () => {
    for (const metadata of [{ provider: 'https://untrusted.invalid' }, { fixtureAvailable: 'yes' }, { model: '' }]) {
      vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ ...capabilities, narration: { ...capabilities.narration, ...metadata } })));
      await expect(getCapabilities()).rejects.toMatchObject({ status: 502 });
    }
  });
});
