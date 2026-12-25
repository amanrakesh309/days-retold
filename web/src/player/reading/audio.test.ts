import { describe, expect, it } from 'vitest';
import { validateAudioBlob } from './audio';

function wav() {
  const data = new ArrayBuffer(52); const view = new DataView(data);
  const put = (offset: number, text: string) => [...text].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
  put(0, 'RIFF'); view.setUint32(4, 44, true); put(8, 'WAVE'); put(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); put(36, 'data'); view.setUint32(40, 8, true);
  return data;
}
describe('audio cache admission', () => {
  it('admits a matching bounded WAV only after decoding succeeds', async () => {
    let decoded = false;
    await validateAudioBlob(new Blob([wav()], { type: 'audio/wav' }), 'wav', async bytes => { decoded = true; expect(bytes.byteLength).toBe(52); });
    expect(decoded).toBe(true);
  });
  it('rejects empty, oversized, unrelated MIME and renamed text before decode', async () => {
    let decoded = 0;
    for (const blob of [new Blob([], { type: 'audio/wav' }), new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'audio/wav' }), new Blob([wav()], { type: 'text/plain' }), new Blob(['not a recording'], { type: 'audio/wav' })]) {
      await expect(validateAudioBlob(blob, 'wav', async () => { decoded++; })).rejects.toThrow();
    }
    expect(decoded).toBe(0);
  });
  it('does not cache a signature-valid clip whose decoder fails', async () => {
    await expect(validateAudioBlob(new Blob([wav()], { type: 'audio/wav' }), 'wav', async () => { throw new Error('Unsupported'); })).rejects.toThrow();
  });
});
