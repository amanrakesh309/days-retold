import { describe, expect, it } from 'vitest';
import { PlaybackController, type PlaybackPorts, type PlaybackSelection } from './controller';
import type { AudioClip } from '../../storage';

const selection: PlaybackSelection = { diaryId: 'fictional-diary', takeId: 'fictional-take', text: 'One knock. Two knocks. Quiet again.', language: 'en-IN', voiceId: 'test-voice-a', provider: 'fixture', model: 'test-recording', format: 'wav', delivery: 'directed', rulesVersion: 1, cues: [0, 1, 2].map(sentence => ({ sentence, emotion: 'whisper', soundAfter: null })) };
function setup() {
  const cache = new Map<number, AudioClip>(); const requested: number[] = []; const played: number[] = []; const operations: string[] = [];
  let fail = 1; let ended: (() => void) | undefined; let failed: (() => void) | undefined; let blocked = false; let disposed = 0;
  const ports: PlaybackPorts = {
    load: async identity => cache.get(identity.partIndex),
    save: async (_selection, clip) => { cache.set(clip.partIndex, clip); },
    request: async (_selection, part, operationId) => { requested.push(part.index); operations.push(operationId); if (part.index === fail) throw new Error('Simulated fixture failure'); return { blob: new Blob(['test-only-byte-stand-in'], { type: 'audio/wav' }), provider: 'fixture', model: 'test-recording', format: 'wav' }; },
    canRequest: () => true,
    media: { load: (_clips, callback, error) => { ended = callback; failed = error; }, play: async index => { if (blocked) { blocked = false; throw new DOMException('Tap needed', 'NotAllowedError'); } played.push(index); }, pause: () => {}, dispose: () => { disposed++; } },
    lock: async (_name, _signal, work) => work(),
  };
  return { cache, requested, played, operations, ports, end: () => ended?.(), mediaError: () => failed?.(), setFail: (value: number) => { fail = value; }, block: () => { blocked = true; }, disposed: () => disposed };
}
describe('ordered narration with isolated fixture adapters', () => {
  it('stops at failed part two, explicitly retries only missing parts, and replays from cache after reload', async () => {
    const f = setup(); const controller = new PlaybackController(f.ports); controller.select(selection);
    await controller.listen();
    expect(f.requested).toEqual([0, 1]); expect(f.played).toEqual([]); expect(f.cache.size).toBe(1);
    expect(controller.state).toMatchObject({ phase: 'failed', partIndex: 1, completedParts: 1, partCount: 3 });
    f.setFail(-1); await controller.listen();
    expect(f.requested).toEqual([0, 1, 1, 2]); expect(new Set(f.operations).size).toBe(4);
    expect(f.played).toEqual([0]);
    f.end(); await Promise.resolve(); expect(f.played).toEqual([0, 1]);
    f.end(); await Promise.resolve(); expect(f.played).toEqual([0, 1, 2]);
    f.end(); expect(controller.state.phase).toBe('complete');
    const reloaded = new PlaybackController(f.ports); reloaded.select(selection); await reloaded.listen({ allowRequest: false });
    expect(f.requested).toEqual([0, 1, 1, 2]); expect(reloaded.state.phase).toBe('playing');
  });
  it('pauses and resumes the current part, and handles autoplay blocking without a second request', async () => {
    const f = setup(); f.setFail(-1); f.block(); const controller = new PlaybackController(f.ports); controller.select(selection);
    await controller.listen(); expect(controller.state.phase).toBe('ready'); expect(f.requested).toEqual([0, 1, 2]);
    await controller.play(); controller.pause(); expect(controller.state.phase).toBe('paused');
    await controller.play(); expect(f.played).toEqual([0, 0]); expect(f.requested).toEqual([0, 1, 2]);
  });
  it('merges duplicate Listen clicks and rechecks the cache inside the shared lock', async () => {
    const f = setup(); f.setFail(-1); let locks = 0;
    f.ports.lock = async (_name, _signal, work) => { locks++; return work(); };
    const controller = new PlaybackController(f.ports); controller.select(selection);
    await Promise.all([controller.listen(), controller.listen()]);
    expect(f.requested).toEqual([0, 1, 2]); expect(locks).toBe(1);
  });
  it('ignores a late clip after voice/language selection changes and disposes media', async () => {
    const f = setup(); let release!: (clip: { blob: Blob; provider: string; model: string; format: string }) => void;
    f.ports.request = () => new Promise(resolve => { release = resolve; });
    const controller = new PlaybackController(f.ports); controller.select(selection); const pending = controller.listen().catch(() => undefined);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(release).toBeTypeOf('function');
    controller.select({ ...selection, voiceId: 'test-voice-b', language: 'hi-IN', cues: [], delivery: 'plain' });
    release({ blob: new Blob(['late'], { type: 'audio/wav' }), provider: 'fixture', model: 'test-recording', format: 'wav' }); await pending;
    expect(f.cache.size).toBe(0); expect(f.played).toEqual([]); expect(controller.state.phase).toBe('idle'); expect(f.disposed()).toBeGreaterThan(0);
  });
  it('never requests missing audio when services are unavailable or the action is cached Replay', async () => {
    const f = setup(); f.ports.canRequest = () => false;
    const controller = new PlaybackController(f.ports); controller.select(selection); await controller.listen();
    expect(controller.state.phase).toBe('unavailable'); expect(f.requested).toEqual([]);
    f.ports.canRequest = () => true; await controller.listen({ allowRequest: false }); expect(f.requested).toEqual([]);
  });
  it('leaves playing on a late media error and retries saved clips locally', async () => {
    const f = setup(); f.setFail(-1); const controller = new PlaybackController(f.ports); controller.select(selection);
    await controller.listen(); f.mediaError(); expect(controller.state.phase).toBe('failed'); expect(f.cache.size).toBe(3);
    f.ports.canRequest = () => false; await controller.listen({ allowRequest: false });
    expect(controller.state.phase).toBe('playing'); expect(f.requested).toEqual([0,1,2]);
  });
});
