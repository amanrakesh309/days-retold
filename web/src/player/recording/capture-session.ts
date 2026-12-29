import { RECORDING_SECONDS } from './limits';
import { prepareWav, type PreparedRecording } from './wav';
export interface CaptureSnapshot { phase: 'idle' | 'requesting' | 'recording' | 'preparing' | 'ready' | 'error'; elapsed: number; prepared: PreparedRecording | null; error: string | null }
export class CaptureSession {
  snapshot: CaptureSnapshot = { phase: 'idle', elapsed: 0, prepared: null, error: null };
  private listeners = new Set<() => void>();
  private generation = 0;
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private preparation: AbortController | null = null;
  private startedAt = 0;
  subscribe(listener: () => void) { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  private update(value: Partial<CaptureSnapshot>) { this.snapshot = { ...this.snapshot, ...value }; this.listeners.forEach(listener => listener()); }
  private stopTracks() { this.stream?.getTracks().forEach(track => track.stop()); this.stream = null; }
  private clearTimer() { if (this.timer !== null) clearInterval(this.timer); this.timer = null; }
  private releaseRecorder() {
    const recorder = this.recorder; this.recorder = null;
    if (recorder) {
      recorder.ondataavailable = null; recorder.onstop = null; recorder.onerror = null;
      if (recorder.state !== 'inactive') { try { recorder.stop(); } catch { /* Track shutdown below still releases the microphone. */ } }
    }
    this.stopTracks(); this.clearTimer(); this.chunks = [];
  }
  private fail() {
    this.releaseRecorder(); this.preparation?.abort(); this.preparation = null;
    this.update({ phase: 'error', prepared: null, error: 'The microphone or recording is unavailable. You can record again or keep typing.' });
  }
  async start(): Promise<void> {
    this.cancel(); const generation = this.generation;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') { this.fail(); return; }
    const mimeType = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) { this.fail(); return; }
    this.update({ phase: 'requesting', elapsed: 0, prepared: null, error: null });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (generation !== this.generation) { stream.getTracks().forEach(track => track.stop()); return; }
      this.stream = stream; const recorder = new MediaRecorder(stream, { mimeType }); this.recorder = recorder; this.chunks = [];
      recorder.ondataavailable = event => { if (generation === this.generation && event.data.size) this.chunks.push(event.data); };
      recorder.onerror = () => { if (generation === this.generation) this.fail(); };
      recorder.onstop = () => {
        if (generation !== this.generation) return;
        if (this.snapshot.phase === 'recording') { this.clearTimer(); this.stopTracks(); this.update({ phase: 'preparing', elapsed: Math.min(RECORDING_SECONDS, Math.floor((performance.now() - this.startedAt) / 1000)) }); }
        if (this.snapshot.phase !== 'preparing') return;
        const recording = new Blob(this.chunks, { type: recorder.mimeType }); this.chunks = [];
        recorder.ondataavailable = null; recorder.onstop = null; recorder.onerror = null; this.recorder = null;
        const preparation = new AbortController(); this.preparation = preparation;
        void prepareWav(recording, preparation.signal).then(prepared => {
          if (generation === this.generation && !preparation.signal.aborted) this.update({ phase: 'ready', prepared, error: null });
        }).catch(() => { if (generation === this.generation && !preparation.signal.aborted) this.fail(); })
          .finally(() => { if (this.preparation === preparation) this.preparation = null; });
      };
      recorder.start(); this.startedAt = performance.now(); this.update({ phase: 'recording' });
      this.timer = setInterval(() => {
        if (generation !== this.generation) return;
        const elapsed = Math.min(RECORDING_SECONDS, Math.floor((performance.now() - this.startedAt) / 1000)); this.update({ elapsed });
        if (performance.now() - this.startedAt >= RECORDING_SECONDS * 1000) this.stop();
      }, 100);
    } catch { if (generation === this.generation) this.fail(); }
  }
  stop() {
    if (this.snapshot.phase !== 'recording' || !this.recorder) return;
    this.clearTimer(); this.update({ phase: 'preparing', elapsed: Math.min(RECORDING_SECONDS, Math.floor((performance.now() - this.startedAt) / 1000)) });
    try { this.recorder.stop(); } catch { this.fail(); }
    this.stopTracks();
  }
  cancel() {
    this.generation++; this.preparation?.abort(); this.preparation = null; this.releaseRecorder();
    this.update({ phase: 'idle', elapsed: 0, prepared: null, error: null });
  }
  dispose() { this.cancel(); this.listeners.clear(); }
}
