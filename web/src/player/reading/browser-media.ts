import type { PlaybackPorts } from './controller';
export function browserMedia(): PlaybackPorts['media'] {
  let audio: HTMLAudioElement | undefined; let clips: Blob[] = []; let index = -1; let url: string | undefined; let ended = () => {}; let failed = () => {}; let generation = 0;
  function dispose() { generation++; if (audio) { audio.pause(); audio.onended = null; audio.onerror = null; audio.removeAttribute('src'); audio.load(); } if (url) URL.revokeObjectURL(url); url = undefined; index = -1; clips = []; }
  return {
    load(values, callback, onError) { dispose(); clips = values; ended = callback; failed = onError ?? (() => {}); },
    async play(next, restart = false) {
      if (!clips[next]) throw new Error('Audio unavailable.');
      audio ??= new Audio(); audio.preload = 'auto'; const activeGeneration = generation; const complete = ended; const error = failed;
      audio.onended = () => { if (generation === activeGeneration) complete(); };
      audio.onerror = () => { if (generation === activeGeneration) error(); };
      if (index !== next) { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(clips[next]); audio.src = url; audio.currentTime = 0; index = next; }
      else if (restart) audio.currentTime = 0;
      await audio.play();
    },
    pause() { audio?.pause(); }, dispose,
  };
}
const queued = new Map<string, Promise<unknown>>();
/** Cross-tab browser locks when supported; the fallback still merges work in this page. */
export async function withPlaybackLock<T>(name: string, signal: AbortSignal, work: () => Promise<T>): Promise<T> {
  if (navigator.locks?.request) return navigator.locks.request(name, { signal }, work);
  const previous = queued.get(name) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(() => { if (signal.aborted) throw new DOMException('Cancelled', 'AbortError'); return work(); });
  queued.set(name, run);
  try { return await run; } finally { if (queued.get(name) === run) queued.delete(name); }
}
