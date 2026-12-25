export async function readBlob(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result as ArrayBuffer); reader.onerror = () => reject(new Error('Audio unavailable.')); reader.readAsArrayBuffer(blob); });
}
export async function decodeAudio(bytes: ArrayBuffer): Promise<void> {
  const context = new AudioContext();
  try {
    const result = await context.decodeAudioData(bytes.slice(0));
    if (!Number.isFinite(result.duration) || result.duration <= 0 || result.duration > 180 || result.numberOfChannels < 1 || result.numberOfChannels > 8) throw new Error('Audio unavailable.');
  } finally { await context.close(); }
}
/** Signatures are checked before a real browser decode; metadata alone never admits audio. */
export async function validateAudioBlob(blob: Blob, format: string, decode: (bytes: ArrayBuffer) => Promise<void> = decodeAudio): Promise<void> {
  const mime = blob.type.toLowerCase().split(';')[0];
  if (!blob.size || blob.size > 5 * 1024 * 1024 || (format === 'wav' ? mime !== 'audio/wav' : format === 'mp3' ? mime !== 'audio/mpeg' : true)) throw new Error('Audio unavailable.');
  const bytes = await readBlob(blob); const view = new DataView(bytes);
  const word = (offset: number, size: number) => String.fromCharCode(...new Uint8Array(bytes, offset, size));
  if (format === 'wav') {
    if (bytes.byteLength < 46 || word(0, 4) !== 'RIFF' || view.getUint32(4, true) !== bytes.byteLength - 8 || word(8, 4) !== 'WAVE' || word(12, 4) !== 'fmt ' || view.getUint32(16, true) !== 16 || view.getUint16(20, true) !== 1 || view.getUint16(22, true) < 1 || word(36, 4) !== 'data' || view.getUint32(40, true) !== bytes.byteLength - 44 || view.getUint16(34, true) !== 16) throw new Error('Audio unavailable.');
  } else if (bytes.byteLength < 4 || !(word(0, 3) === 'ID3' || (view.getUint8(0) === 0xff && (view.getUint8(1) & 0xe0) === 0xe0))) throw new Error('Audio unavailable.');
  await decode(bytes);
}
