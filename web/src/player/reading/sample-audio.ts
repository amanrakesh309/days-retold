import manifest from '../../../../fixtures/approved-audio-manifest.json';
import type { Language } from '../../../../contracts/api';
import { planNarration, type NarrationPart } from '../../domain/narration/planner';
import type { PlaybackSelection, PreparedClip } from './controller';
import { validateAudioBlob } from './audio';

interface ApprovedClip {
  passage: string; exactText: string; finalScript: string; language: Language; voiceId: string; voiceLabel: string;
  provider: string; model: string; delivery: 'plain' | 'directed'; rulesVersion: number; partIndex: number; partCount: number;
  codec: string; mimeType: string; localPath: string; sha256: string; bytes: number; approval: { status: string };
}
const clips = (manifest.clips as unknown as ApprovedClip[]).filter(clip => clip.approval?.status === 'approved'
  && clip.provider === 'fixture' && clip.model === 'macos-system-speech' && clip.codec === 'wav' && clip.mimeType === 'audio/wav');
const assets = import.meta.glob('../../assets/sample-audio/*.wav', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export function sampleVoices(text: string, language: Language) {
  return [...new Map(clips.filter(clip => clip.passage === text && clip.language === language).map(clip => [clip.voiceId,
    { key: JSON.stringify([clip.voiceId, clip.provider, clip.model, clip.codec]), id: clip.voiceId, label: clip.voiceLabel,
      provider: clip.provider, model: clip.model, format: clip.codec, saved: true }])).values()];
}
function matching(selection: PlaybackSelection, part: NarrationPart, count: number) {
  return clips.find(clip => clip.passage === selection.text && clip.exactText === part.text && clip.finalScript === part.finalScript
    && clip.language === selection.language && clip.voiceId === selection.voiceId && clip.delivery === selection.delivery
    && clip.rulesVersion === selection.rulesVersion && clip.partIndex === part.index && clip.partCount === count
    && clip.provider === selection.provider && clip.model === selection.model && clip.codec === selection.format);
}
export function hasSamplePlan(selection: PlaybackSelection): boolean {
  try {
    const plan = planNarration({ text: selection.text, cues: selection.cues, delivery: selection.delivery, rulesVersion: selection.rulesVersion });
    return plan.delivery === selection.delivery && plan.parts.every(part => Boolean(matching(selection, part, plan.parts.length)));
  } catch { return false; }
}
/** Loads a bundled approved clip, never a processing endpoint. Guarded repository writes happen afterwards. */
export async function loadSamplePart(selection: PlaybackSelection, part: NarrationPart, count: number, signal: AbortSignal): Promise<PreparedClip> {
  const clip = matching(selection, part, count);
  const url = clip && assets[`../../assets/sample-audio/${clip.localPath.split('/').at(-1)}`];
  if (!clip || !url || signal.aborted) throw new Error('Matching sample recording is unavailable.');
  const response = await fetch(url, { signal, credentials: 'same-origin' });
  if (!response.ok) throw new Error('The saved sample recording could not be opened.');
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== clip.bytes || bytes.byteLength > 5 * 1024 * 1024) throw new Error('Unmatched sample recording.');
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(value => value.toString(16).padStart(2, '0')).join('');
  if (digest !== clip.sha256 || signal.aborted) throw new Error('Unmatched sample recording.');
  const blob = new Blob([bytes], { type: 'audio/wav' });
  await validateAudioBlob(blob, 'wav');
  if (signal.aborted) throw new Error('Audio stopped.');
  return { blob, provider: clip.provider, model: clip.model, format: clip.codec };
}
