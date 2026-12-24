import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const fixture = JSON.parse(await readFile(new URL('../fixtures/blue-door-comparison.json', import.meta.url), 'utf8'));

/** Offline HTTP fixture only. No forwarding, credentials, audio generation or body logging. */
export function createProviderStub() {
  let requests = 0;
  return http.createServer(async (request, response) => {
    const send = (status, payload) => {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Provider': 'fixture' });
      response.end(JSON.stringify(payload));
    };
    if (request.method === 'GET' && request.url === '/_stats') {
      return send(200, { provider: 'fixture', requests, paidRequests: 0 });
    }
    if (request.method !== 'POST' || !['/v1/chat/completions', '/speech-to-text', '/translate', '/text-to-speech'].includes(request.url)) {
      return send(404, { code: 'NOT_FOUND', message: 'Unknown fixture route.', retryable: false, operationId: 'fixture-not-found' });
    }
    // Drain bounded input without retaining it. This server never contacts an upstream.
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 1_000_000) return send(413, { code: 'INPUT_TOO_LARGE', message: 'Fixture input is too large.', retryable: false, operationId: 'fixture-too-large' });
    }
    requests += 1;
    if (request.url === '/text-to-speech') {
      return send(503, { code: 'APPROVED_AUDIO_UNAVAILABLE', message: 'No matching approved clip is bundled.', retryable: false, operationId: 'fixture-audio-unavailable' });
    }
    if (request.url === '/speech-to-text') return send(200, { transcript: fixture.sourceEntry, language_code: 'en-IN', fixture: true });
    if (request.url === '/translate') return send(200, { translated_text: 'नीले दरवाज़े के पार से दस्तक आई।', fixture: true });
    return send(200, {
      model: 'fixture-v1',
      choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({ title: fixture.title, scene: fixture.scene, cues: [], proposal: null }) } }],
      fixture: true,
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] ?? 9091);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Choose an unprivileged local port.');
  createProviderStub().listen(port, '127.0.0.1', () => {
    console.log(`Fictional provider stub listening on http://127.0.0.1:${port}. No audio or upstream requests.`);
  });
}
