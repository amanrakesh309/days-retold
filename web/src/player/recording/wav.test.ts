import { describe, expect, it } from 'vitest';
import { encodeWav } from './wav';

describe('canonical transient recording WAV', () => {
  it('encodes signed PCM16 at 16 kHz with a canonical exact-length header', () => {
    const result = encodeWav([new Float32Array([1, -1, 0])], 16000);
    const view = new DataView(result.bytes);
    const ascii = (start: number, count: number) => String.fromCharCode(...new Uint8Array(result.bytes, start, count));
    expect(ascii(0, 4)).toBe('RIFF'); expect(ascii(8, 4)).toBe('WAVE'); expect(ascii(12, 4)).toBe('fmt '); expect(ascii(36, 4)).toBe('data');
    expect(result.bytes.byteLength).toBe(50); expect(view.getUint32(4, true)).toBe(42);
    expect(view.getUint16(20, true)).toBe(1); expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(16000); expect(view.getUint32(28, true)).toBe(32000);
    expect(view.getUint16(32, true)).toBe(2); expect(view.getUint16(34, true)).toBe(16); expect(view.getUint32(40, true)).toBe(6);
    expect([view.getInt16(44, true), view.getInt16(46, true), view.getInt16(48, true)]).toEqual([32767, -32768, 0]);
    expect(result.sampleCount).toBe(3); expect(result.limited).toBe(false);
  });
  it('downmixes every channel and resamples the complete decoded clip', () => {
    const result = encodeWav([new Float32Array([1, 1, 1, -1, -1, -1]), new Float32Array([-1, -1, -1, 1, 1, 1])], 48000);
    const view = new DataView(result.bytes);
    expect(result.sampleCount).toBe(2);
    expect([view.getInt16(44, true), view.getInt16(46, true)]).toEqual([0, 0]);
  });
  it('bounds the prepared recording to thirty seconds and reports the limit', () => {
    const result = encodeWav([new Float32Array(480001)], 16000);
    expect(result.sampleCount).toBe(480000); expect(result.bytes.byteLength).toBe(960044); expect(result.limited).toBe(true);
  });
  it.each([[], [new Float32Array()], [new Float32Array([Number.NaN])], [new Float32Array([1]), new Float32Array([1, 2])]].map(channels => ({ channels })))('rejects unusable sample buffers', ({ channels }) => {
    expect(() => encodeWav(channels, 16000)).toThrow();
  });
});
