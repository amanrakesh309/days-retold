import { RECORDING_SAMPLES } from './limits';
export interface WavData { bytes: ArrayBuffer; sampleCount: number; limited: boolean }
export class RecordingError extends Error {
  constructor(message = 'This recording could not be prepared. You can record again or keep typing.') { super(message); }
}
/** The source is a complete decoded clip. No microphone data leaves this pure conversion. */
export function encodeWav(channels: readonly Float32Array[], sampleRate: number): WavData {
  if (!Number.isFinite(sampleRate) || sampleRate < 8000 || sampleRate > 384000 || !channels.length || channels.length > 32
    || !channels[0].length || channels.some(channel => channel.length !== channels[0].length)) throw new RecordingError();
  const available = Math.floor(channels[0].length * 16000 / sampleRate);
  const sampleCount = Math.min(RECORDING_SAMPLES, available);
  if (!sampleCount) throw new RecordingError();
  const bytes = new ArrayBuffer(44 + sampleCount * 2); const view = new DataView(bytes);
  const label = (offset: number, value: string) => [...value].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
  label(0, 'RIFF'); view.setUint32(4, bytes.byteLength - 8, true); label(8, 'WAVE'); label(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  label(36, 'data'); view.setUint32(40, sampleCount * 2, true);
  for (let index = 0; index < sampleCount; index++) {
    const position = index * sampleRate / 16000; const left = Math.floor(position); const right = Math.min(left + 1, channels[0].length - 1); const fraction = position - left;
    let mono = 0;
    for (const channel of channels) {
      const value = channel[left] + (channel[right] - channel[left]) * fraction;
      if (!Number.isFinite(value)) throw new RecordingError();
      mono += value / channels.length;
    }
    mono = Math.max(-1, Math.min(1, mono));
    view.setInt16(44 + index * 2, Math.round(mono * (mono < 0 ? 32768 : 32767)), true);
  }
  return { bytes, sampleCount, limited: available > RECORDING_SAMPLES };
}

export interface PreparedRecording { wav: Blob; durationSeconds: number; limited: boolean }
/** Decode the actual browser codec; relabelling a compressed recording as WAV is never used. */
export async function prepareWav(recording: Blob, signal?: AbortSignal): Promise<PreparedRecording> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  if (!recording.size || typeof AudioContext === 'undefined' || typeof OfflineAudioContext === 'undefined') throw new RecordingError();
  const context = new AudioContext(); let closed = false;
  let source: AudioBufferSourceNode | null = null;
  const close = () => { if (!closed) { closed = true; void context.close().catch(() => undefined); } };
  signal?.addEventListener('abort', close, { once: true });
  try {
    const audio = await context.decodeAudioData(await recording.arrayBuffer());
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const available = Math.floor(audio.getChannelData(0).length * 16000 / audio.sampleRate);
    const frames = Math.min(RECORDING_SAMPLES, available);
    if (!Number.isFinite(frames) || frames < 1) throw new RecordingError();
    const renderer = new OfflineAudioContext(1, frames, 16000);
    source = renderer.createBufferSource(); source.buffer = audio; source.connect(renderer.destination); source.start();
    const rendered = await renderer.startRendering();
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const prepared = encodeWav([rendered.getChannelData(0)], rendered.sampleRate);
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    return { wav: new Blob([prepared.bytes], { type: 'audio/wav' }), durationSeconds: prepared.sampleCount / 16000, limited: available > RECORDING_SAMPLES };
  } catch (error) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (error instanceof RecordingError) throw error;
    throw new RecordingError();
  } finally { signal?.removeEventListener('abort', close); source?.disconnect(); close(); }
}
