import type { SpeechLanguage } from '../../../../contracts/api';
import type { TranscriptionMode, TranscriptionResult } from '../../api/transcriptions';
import { RecordingError } from './wav';
import { RECORDING_MAX_BYTES, TRANSCRIPTION_PART_SAMPLES, WAV_HEADER_BYTES } from './limits';
function current(signal?: AbortSignal) { if (signal?.aborted) throw new DOMException('Aborted', 'AbortError'); }
/** Split canonical PCM bytes without decoding again, overlapping, dropping samples or relabelling codecs. */
export async function splitRecording(wav: Blob, signal?: AbortSignal): Promise<Blob[]> {
  current(signal);
  if (wav.type !== 'audio/wav' || wav.size < 46 || wav.size > RECORDING_MAX_BYTES) throw new RecordingError();
  const bytes = await wav.arrayBuffer(); current(signal); const data = new DataView(bytes);
  const tag = (offset: number, text: string) => [...text].every((letter, index) => data.getUint8(offset + index) === letter.charCodeAt(0));
  if ((bytes.byteLength - WAV_HEADER_BYTES) % 2 || !tag(0, 'RIFF') || !tag(8, 'WAVE') || !tag(12, 'fmt ') || !tag(36, 'data')
    || data.getUint32(4, true) !== bytes.byteLength - 8 || data.getUint32(16, true) !== 16 || data.getUint16(20, true) !== 1
    || data.getUint16(22, true) !== 1 || data.getUint32(24, true) !== 16000 || data.getUint32(28, true) !== 32000
    || data.getUint16(32, true) !== 2 || data.getUint16(34, true) !== 16 || data.getUint32(40, true) !== bytes.byteLength - WAV_HEADER_BYTES) throw new RecordingError();
  const parts: Blob[] = [];
  for (let start = WAV_HEADER_BYTES; start < bytes.byteLength; start += TRANSCRIPTION_PART_SAMPLES * 2) {
    const end = Math.min(bytes.byteLength, start + TRANSCRIPTION_PART_SAMPLES * 2);
    const header = bytes.slice(0, WAV_HEADER_BYTES); const view = new DataView(header);
    view.setUint32(4, WAV_HEADER_BYTES + end - start - 8, true); view.setUint32(40, end - start, true);
    parts.push(new Blob([header, bytes.slice(start, end)], { type: 'audio/wav' }));
  }
  return parts;
}
export interface TranscriptionProgress { current: number; total: number; completed: number }
/** Transient reviewed work only. Successful parts survive an explicit retry; failures never retry themselves. */
export class TranscriptionSequence {
  private results: TranscriptionResult[] = [];
  private constructor(readonly recording: Blob, readonly mode: TranscriptionMode, private parts: Blob[], readonly languageCode: SpeechLanguage | 'unknown') {}
  static async create(recording: Blob, mode: TranscriptionMode, signal?: AbortSignal, languageCode: SpeechLanguage | 'unknown' = 'unknown') {
    return new TranscriptionSequence(recording, mode, await splitRecording(recording, signal), languageCode);
  }
  get total() { return this.parts.length; }
  get completed() { return this.results.length; }
  get transcriptSoFar() { return this.results.map(result => result.transcript.trim()).join('\n\n'); }
  async run(send: (part: Blob, index: number) => Promise<TranscriptionResult>, signal?: AbortSignal, progress?: (value: TranscriptionProgress) => void): Promise<TranscriptionResult> {
    for (let index = this.results.length; index < this.parts.length; index++) {
      current(signal); progress?.({ current: index + 1, total: this.total, completed: this.completed });
      const result = await send(this.parts[index], index); current(signal);
      if (this.results.length && (result.provider !== this.results[0].provider || result.model !== this.results[0].model)) throw new RecordingError();
      this.results.push(result);
    }
    current(signal); const last = this.results.at(-1)!;
    return { ...last, transcript: this.results.map(result => result.transcript.trim()).join('\n\n'),
      detectedLanguage: this.results.every(result => result.detectedLanguage === last.detectedLanguage) ? last.detectedLanguage : null };
  }
}
