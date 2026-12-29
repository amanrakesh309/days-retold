import { Blob as NodeBlob } from 'node:buffer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CaptureSession } from './capture-session';
import { installOfflineAudioContext } from './test-offline-audio';

let stoppedTracks: number; let stoppedRecorders: number; let closedContexts: number; let microphoneRequests: number;
const fakeStream = () => ({ getTracks: () => [{ stop() { stoppedTracks++; } }] }) as unknown as MediaStream;
class FakeRecorder {
  static latest: FakeRecorder | null = null;
  static isTypeSupported(type: string): boolean { return type === 'audio/webm;codecs=opus'; }
  state = 'inactive'; mimeType = 'audio/webm;codecs=opus';
  ondataavailable: ((event: BlobEvent) => void) | null = null; onstop: (() => void) | null = null; onerror: (() => void) | null = null;
  constructor() { FakeRecorder.latest = this; }
  start() { this.state = 'recording'; }
  stop() { this.state = 'inactive'; stoppedRecorders++; this.ondataavailable?.({ data: new Blob([new Uint8Array([1, 2, 3])], { type: this.mimeType }) } as BlobEvent); queueMicrotask(() => this.onstop?.()); }
}
beforeEach(() => {
  stoppedTracks = 0; stoppedRecorders = 0; closedContexts = 0; microphoneRequests = 0;
  vi.stubGlobal('Blob', NodeBlob); vi.stubGlobal('MediaRecorder', FakeRecorder);
  installOfflineAudioContext();
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => { microphoneRequests++; return fakeStream(); } } });
  vi.stubGlobal('AudioContext', class {
    async decodeAudioData(bytes: ArrayBuffer) { expect(bytes.byteLength).toBe(3); return { sampleRate: 16000, numberOfChannels: 1, getChannelData: () => new Float32Array(16000) }; }
    async close() { closedContexts++; }
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
async function prepared(session: CaptureSession) {
  for (let count = 0; count < 20 && session.snapshot.phase !== 'ready'; count++) await Promise.resolve();
}
describe('microphone lifetime and complete-clip preparation', () => {
  it('stops the actual tracks and prepares the complete recorded clip without uploading', async () => {
    const session = new CaptureSession();
    await session.start(); expect(session.snapshot.phase).toBe('recording'); expect(microphoneRequests).toBe(1);
    session.stop(); await prepared(session);
    expect(stoppedTracks).toBe(1); expect(stoppedRecorders).toBe(1); expect(closedContexts).toBe(1);
    expect(session.snapshot.phase).toBe('ready'); expect(session.snapshot.prepared?.wav.type).toBe('audio/wav'); expect(session.snapshot.prepared?.wav.size).toBe(32044);
    session.cancel(); expect(session.snapshot.prepared).toBeNull(); expect(session.snapshot.phase).toBe('idle');
  });
  it('stops a stream that resolves after permission was cancelled', async () => {
    let granted!: (stream: MediaStream) => void;
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => new Promise<MediaStream>(resolve => { granted = resolve; }) } });
    const session = new CaptureSession(); const opening = session.start();
    expect(session.snapshot.phase).toBe('requesting'); session.cancel(); granted(fakeStream()); await opening;
    expect(stoppedTracks).toBe(1); expect(session.snapshot.phase).toBe('idle'); expect(session.snapshot.prepared).toBeNull();
  });
  it('enforces the two-minute stop and releases microphone tracks', async () => {
    vi.useFakeTimers(); const session = new CaptureSession(); await session.start();
    await vi.advanceTimersByTimeAsync(30000); expect(session.snapshot.phase).toBe('recording'); expect(stoppedTracks).toBe(0);
    await vi.advanceTimersByTimeAsync(90000); await prepared(session);
    expect(stoppedTracks).toBe(1); expect(stoppedRecorders).toBe(1); expect(session.snapshot.elapsed).toBe(120); expect(session.snapshot.phase).toBe('ready');
    session.dispose(); expect(session.snapshot.prepared).toBeNull();
  });
  it('keeps typing available after denied permission or unsupported capture', async () => {
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => { throw new DOMException('Denied', 'NotAllowedError'); } } });
    const session = new CaptureSession(); await session.start();
    expect(session.snapshot.phase).toBe('error'); expect(session.snapshot.error).toContain('keep typing');
    vi.stubGlobal('MediaRecorder', class extends FakeRecorder { static isTypeSupported() { return false; } });
    await session.start(); expect(session.snapshot.phase).toBe('error'); expect(session.snapshot.prepared).toBeNull();
  });
  it('handles a recorder stopping by itself and still releases the microphone', async () => {
    const session = new CaptureSession(); await session.start();
    FakeRecorder.latest!.stop(); await prepared(session);
    expect(session.snapshot.phase).toBe('ready'); expect(stoppedTracks).toBe(1); expect(closedContexts).toBe(1);
    session.dispose();
  });
  it('closes decoder resources after failure and cancellation, without retaining a late prepared WAV', async () => {
    vi.stubGlobal('AudioContext', class { async decodeAudioData() { throw new Error('Synthetic decoder failure'); } async close() { closedContexts++; } });
    const failed = new CaptureSession(); await failed.start(); failed.stop();
    for (let count = 0; count < 20 && failed.snapshot.phase !== 'error'; count++) await Promise.resolve();
    expect(failed.snapshot.phase).toBe('error'); expect(closedContexts).toBe(1); expect(failed.snapshot.prepared).toBeNull();
    let decoded!: (value: unknown) => void;
    vi.stubGlobal('AudioContext', class { decodeAudioData() { return new Promise(resolve => { decoded = resolve; }); } async close() { closedContexts++; } });
    const cancelled = new CaptureSession(); await cancelled.start(); cancelled.stop();
    for (let count = 0; count < 20 && !decoded; count++) await Promise.resolve();
    cancelled.dispose(); decoded({ sampleRate: 16000, numberOfChannels: 1, getChannelData: () => new Float32Array(16000) });
    await prepared(cancelled);
    expect(closedContexts).toBe(2); expect(cancelled.snapshot.phase).toBe('idle'); expect(cancelled.snapshot.prepared).toBeNull();
  });
});
