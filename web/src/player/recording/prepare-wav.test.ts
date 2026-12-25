import { Blob as NodeBlob } from 'node:buffer';
import { afterEach, expect, it, vi } from 'vitest';
import { prepareWav } from './wav';
afterEach(() => vi.unstubAllGlobals());
it('renders the complete decoded recording as mono16k before PCM encoding', async () => {
  vi.stubGlobal('Blob', NodeBlob); let closed = 0;
  const decoded = { numberOfChannels: 2, sampleRate: 48000, getChannelData: () => new Float32Array([1, 1, 1, -1, -1, -1]) };
  vi.stubGlobal('AudioContext', class { async decodeAudioData(bytes: ArrayBuffer) { expect(bytes.byteLength).toBe(3); return decoded; } async close() { closed++; } });
  vi.stubGlobal('OfflineAudioContext', class {
    destination = {}; source = { buffer: null as unknown, connected: false, started: false, connect: (destination: unknown) => { this.source.connected = destination === this.destination; }, start: () => { this.source.started = true; }, disconnect() {} };
    constructor(channels: number, length: number, sampleRate: number) { expect([channels, length, sampleRate]).toEqual([1, 2, 16000]); }
    createBufferSource() { return this.source; }
    async startRendering() { const complete = this.source.buffer === decoded && this.source.connected && this.source.started; return { numberOfChannels: 1, sampleRate: 16000, getChannelData: () => new Float32Array(complete ? [.5, -.5] : [0, 0]) }; }
  });
  const result = await prepareWav(new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' }));
  const bytes = new DataView(await result.wav.arrayBuffer());
  expect([bytes.getInt16(44, true), bytes.getInt16(46, true)]).toEqual([16384, -16384]);
  expect(closed).toBe(1); expect(result.wav.type).toBe('audio/wav');
});
