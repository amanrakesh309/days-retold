import { Blob as NodeBlob } from 'node:buffer';
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { encodeWav } from './wav';
import { splitRecording, TranscriptionSequence } from './transcription-sequence';
import type { TranscriptionResult } from '../../api/transcriptions';
beforeEach(() => vi.stubGlobal('Blob', NodeBlob)); afterEach(() => vi.unstubAllGlobals());
const wav = (samples: number) => new Blob([encodeWav([new Float32Array(samples).fill(.25)], 16000).bytes], { type: 'audio/wav' });
const result = (index: number): TranscriptionResult => ({ transcript: `Fictional part ${index + 1}.`, detectedLanguage: 'en-IN', provider: 'fixture', model: 'fixture-v1', operationId: `fictional-${index}` });
it('splits exactly two minutes into four valid requests without dropping or overlapping PCM bytes', async () => {
  const source = wav(1920000), parts = await splitRecording(source); expect(parts.map(part => part.size)).toEqual([960044,960044,960044,960044]);
  const payloads: Uint8Array[] = [];
  for (const part of parts) { const bytes = await part.arrayBuffer(), header = new DataView(bytes); expect(header.getUint32(4,true)).toBe(part.size-8); expect(header.getUint32(40,true)).toBe(part.size-44); payloads.push(new Uint8Array(bytes,44)); }
  const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
  expect(hash(Buffer.concat(payloads))).toBe(hash(new Uint8Array(await source.arrayBuffer(),44)));
});
it('keeps the last partial second and rejects oversized or relabelled containers', async () => {
  expect((await splitRecording(wav(480001))).map(part=>part.size)).toEqual([960044,46]);
  await expect(splitRecording(new Blob([new Uint8Array(3840045)], { type: 'audio/wav' }))).rejects.toThrow();
  await expect(splitRecording(new Blob(['not a real WAV'.repeat(8)], { type: 'audio/wav' }))).rejects.toThrow();
});
it('does not send during preparation and resumes only uncompleted parts after an explicit retry', async () => {
  const sequence=await TranscriptionSequence.create(wav(1920000),'codemix'); const calls:number[]=[];
  expect(sequence.completed).toBe(0);
  await expect(sequence.run(async (_part,index)=>{calls.push(index);if(index===1)throw new Error('Fictional failure');return result(index);})).rejects.toThrow('Fictional failure');
  expect(calls).toEqual([0,1]);expect(sequence.completed).toBe(1);
  const combined=await sequence.run(async (_part,index)=>{calls.push(index);return result(index);});
  expect(calls).toEqual([0,1,1,2,3]);expect(combined.transcript).toBe('Fictional part 1.\n\nFictional part 2.\n\nFictional part 3.\n\nFictional part 4.');
});
it('cancels the queue and ignores a late part result', async () => {
  const sequence=await TranscriptionSequence.create(wav(960000),'transcribe'),controller=new AbortController();let release!:(value:TranscriptionResult)=>void;
  const send=vi.fn(()=>new Promise<TranscriptionResult>(resolve=>{release=resolve;}));const pending=sequence.run(send,controller.signal);controller.abort();release(result(0));
  await expect(pending).rejects.toMatchObject({name:'AbortError'});expect(send).toHaveBeenCalledTimes(1);expect(sequence.completed).toBe(0);
});
