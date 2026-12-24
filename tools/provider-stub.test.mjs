import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createProviderStub } from './provider-stub.mjs';

test('fixture server binds only loopback, never supplies fake audio, and counts fixture requests', async () => {
  const server = createProviderStub();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    assert.equal(server.address().address, '127.0.0.1');
    const base = `http://127.0.0.1:${server.address().port}`;
    const result = await fetch(`${base}/v1/chat/completions`, { method: 'POST', body: '{"synthetic":"DO_NOT_ECHO"}' });
    assert.equal(result.headers.get('x-provider'), 'fixture');
    const story = await result.text();
    assert.ok(story.includes('A Knock in Reply'));
    assert.ok(!story.includes('DO_NOT_ECHO'));
    const audio = await fetch(`${base}/text-to-speech`, { method: 'POST', body: '{}' });
    assert.equal(audio.status, 503);
    assert.equal((await audio.json()).code, 'APPROVED_AUDIO_UNAVAILABLE');
    assert.deepEqual(await (await fetch(`${base}/_stats`)).json(), { provider: 'fixture', requests: 2, paidRequests: 0 });
    assert.equal((await fetch(`${base}/unknown`)).status, 404);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
