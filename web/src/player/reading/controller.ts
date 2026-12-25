import type { Delivery, Language, NarrationCue } from '../../../../contracts/api';
import type { AudioClip } from '../../storage';
import { planNarration, type NarrationPart } from '../../domain/narration/planner';
export interface PlaybackSelection { diaryId: string; takeId: string; text: string; language: Language; voiceId: string; provider: string; model: string; format: string; delivery: Delivery; rulesVersion: number; cues?: NarrationCue[] }
export type ClipIdentity = Omit<AudioClip, 'cacheKey' | 'blob' | 'size' | 'lastPlayedAt'>;
export interface PreparedClip { blob: Blob; provider: string; model: string; format: string; warning?: 'adjusted-direction' | 'incomplete-quality-checks' }
export interface PlaybackPorts { load(identity: ClipIdentity): Promise<AudioClip | undefined>; save(selection: PlaybackSelection, clip: AudioClip, signal: AbortSignal): Promise<void>; request(selection: PlaybackSelection, part: NarrationPart, operationId: string, playbackId: string, signal: AbortSignal): Promise<PreparedClip>; canRequest(selection: PlaybackSelection): boolean; key?(identity: ClipIdentity): string; media: { load(clips: Blob[], onEnded: () => void, onError?: () => void): void; play(index: number, restart?: boolean): Promise<void>; pause(): void; dispose(): void }; lock?<T>(name: string, signal: AbortSignal, work: () => Promise<T>): Promise<T> }
export interface PlaybackState { phase: 'idle'|'preparing'|'ready'|'playing'|'paused'|'complete'|'failed'|'cancelled'|'unavailable'; partIndex: number; partCount: number; completedParts: number; message: string; warning?: PreparedClip['warning'] }
export class PlaybackController {
  state: PlaybackState = { phase: 'idle', partIndex: 0, partCount: 0, completedParts: 0, message: '' };
  private selection?: PlaybackSelection;
  private action?: AbortController;
  private work?: Promise<void>;
  private listeners = new Set<() => void>();
  private mediaReady = false;
  constructor(private readonly ports: PlaybackPorts) {}
  private update(update: Partial<PlaybackState>) { this.state = { ...this.state, ...update }; this.listeners.forEach(callback => callback()); }
  select(selection: PlaybackSelection) {
    this.cancel(); this.selection = selection;
    this.update({ phase: 'idle', partIndex: 0, partCount: 0, completedParts: 0, message: '', warning: undefined });
  }
  listen(options: { allowRequest?: boolean } = {}): Promise<void> {
    if (this.work) return this.work;
    if (!this.selection) return Promise.resolve();
    const selection = this.selection; const action = new AbortController(); this.action = action;
    const run = async () => {
      let parts: NarrationPart[];
      try { parts = planNarration({ text: selection.text, cues: selection.cues, delivery: selection.delivery, rulesVersion: selection.rulesVersion }).parts; }
      catch { this.update({ phase: 'unavailable', message: 'This passage can’t be voiced in this form. You can keep reading.' }); return; }
      const clips: Blob[] = []; const playbackId = crypto.randomUUID();
      this.update({ phase: 'preparing', partCount: parts.length, partIndex: 0, completedParts: 0, message: 'Preparing part 1 of ' + parts.length + '…' });
      const current = () => this.action === action && !action.signal.aborted;
      const prepare = async () => {
        for (const part of parts) {
          if (!current()) return;
          this.update({ partIndex: part.index, completedParts: clips.length, message: `Preparing part ${part.index + 1} of ${parts.length}…` });
          const identity: ClipIdentity = { diaryId: selection.diaryId, takeId: selection.takeId, text: selection.text, language: selection.language, voiceId: selection.voiceId, provider: selection.provider, model: selection.model, format: selection.format, delivery: selection.delivery, rulesVersion: selection.rulesVersion, partIndex: part.index, finalScript: part.finalScript };
          const cached = await this.ports.load(identity);
          if (!current()) return;
          if (cached) { clips.push(cached.blob); continue; }
          if (options.allowRequest === false || !this.ports.canRequest(selection)) { this.update({ phase: 'unavailable', completedParts: clips.length, message: 'Matching audio is unavailable. Your story is ready to read.' }); return; }
          const result = await this.ports.request(selection, part, crypto.randomUUID(), playbackId, action.signal);
          if (!current()) return;
          if (result.provider !== selection.provider || result.model !== selection.model || result.format !== selection.format || !result.blob.size) throw new Error('Unmatched audio');
          const clip: AudioClip = { ...identity, cacheKey: this.ports.key?.(identity) ?? JSON.stringify(identity), blob: result.blob, size: result.blob.size, lastPlayedAt: null };
          await this.ports.save(selection, clip, action.signal);
          if (!current()) return;
          clips.push(result.blob);
          if (result.warning) this.update({ warning: result.warning });
        }
        if (!current()) return;
        this.ports.media.load(clips, () => {
          if (!current() || this.state.phase !== 'playing') return;
          if (this.state.partIndex + 1 < parts.length) { this.update({ partIndex: this.state.partIndex + 1 }); void this.play(); }
          else { this.ports.media.dispose(); this.mediaReady = false; this.update({ phase: 'complete', message: 'Ready to replay.' }); }
        }, () => { if (current()) { this.ports.media.pause(); this.update({ phase: 'failed', message: 'Audio playback stopped. Your story and saved parts are still here.' }); } });
        this.mediaReady = true;
        this.update({ phase: 'ready', partIndex: 0, completedParts: clips.length, message: 'Audio is ready.' });
        await this.play(true);
      };
      try {
        const name = `days-retold-audio:${selection.diaryId}:${selection.takeId}:${selection.language}:${selection.voiceId}:${selection.delivery}`;
        if (this.ports.lock) await this.ports.lock(name, action.signal, prepare); else await prepare();
      } catch {
        if (current()) this.update({ phase: 'failed', completedParts: clips.length, message: `Part ${this.state.partIndex + 1} didn’t finish. ${clips.length ? `${clips.length} ${clips.length === 1 ? 'part is' : 'parts are'} saved.` : 'Your story is still here.'}` });
      }
    };
    const work = run().finally(() => { if (this.work === work) this.work = undefined; });
    this.work = work; return work;
  }
  async play(restart = false) {
    if (!this.mediaReady || !this.action || this.action.signal.aborted) return;
    const action = this.action;
    try {
      await this.ports.media.play(this.state.partIndex, restart);
      if (this.action === action && !action.signal.aborted) this.update({ phase: 'playing', message: `Part ${this.state.partIndex + 1} of ${this.state.partCount}` });
    } catch { if (this.action === action && !action.signal.aborted) this.update({ phase: 'ready', message: 'Audio is ready. Tap Play to begin.' }); }
  }
  pause() { if (this.state.phase === 'playing') { this.ports.media.pause(); this.update({ phase: 'paused', message: `Paused · Part ${this.state.partIndex + 1} of ${this.state.partCount}` }); } }
  cancel() { this.action?.abort(); this.action = undefined; this.work = undefined; this.ports.media.dispose(); this.mediaReady = false; this.update({ phase: 'cancelled', message: 'Audio stopped. Your story is here.' }); }
  subscribe(callback: () => void) { this.listeners.add(callback); return () => { this.listeners.delete(callback); }; }
  dispose() { this.cancel(); this.listeners.clear(); }
}
