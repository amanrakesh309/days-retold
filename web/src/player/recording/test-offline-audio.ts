import { vi } from 'vitest';
/** Silent in-process media adapter for tests; never imported by application code. */
export function installOfflineAudioContext() {
  vi.stubGlobal('OfflineAudioContext', class {
    destination = {}; private frames: number;
    constructor(_channels: number, frames: number, _rate: number) { this.frames = frames; }
    createBufferSource() { return { buffer: null, connect() {}, start() {}, disconnect() {} }; }
    async startRendering() { return { numberOfChannels: 1, sampleRate: 16000, getChannelData: () => new Float32Array(this.frames) }; }
  });
}
