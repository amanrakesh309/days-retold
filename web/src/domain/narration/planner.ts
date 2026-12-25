import type { Emotion, NarrationCue, Sound } from '../../../../contracts/api';

const emotions = new Set(['happy', 'sad', 'angry', 'fear', 'confused', 'lust', 'whisper', 'shout']);
const sounds = new Set(['LAUGH', 'CRY', 'SIGH', 'COUGH']);
const punctuation = /[.!?।॥]/u;
const closing = /["'”’»\)\]\}]/u;
const whitespace = /\s/u;
const abbreviation = /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc)|\b[A-Z])\.\s+\p{L}/u;

function isContinuingLetter(value: string): boolean { return /\p{L}/u.test(value) && !/\p{Lu}/u.test(value); }
function ambiguousBoundaries(text: string): boolean {
  if (abbreviation.test(text)) return true;
  // Uncased scripts cannot reliably distinguish a continued ellipsis from a new sentence.
  for (const match of text.matchAll(/\.{2,}["'”’»\)\]\}]*\s+(\p{L})/gu)) {
    if (!/[\p{Ll}\p{Lu}]/u.test(match[1])) return true;
  }
  return false;
}

/** These spans retain their original whitespace; concatenating them is lossless. */
export function splitSentences(text: string): string[] {
  const spans: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (!punctuation.test(text[i])) continue;
    const runStart = i;
    while (i + 1 < text.length && punctuation.test(text[i + 1])) i++;
    const runEnd = i + 1;
    let end = runEnd;
    while (end < text.length && closing.test(text[end])) end++;
    if (end < text.length && !whitespace.test(text[end])) continue;
    while (end < text.length && whitespace.test(text[end])) end++;
    const internalEllipsis = /^\.{2,}$/u.test(text.slice(runStart, runEnd)) && end < text.length && isContinuingLetter(String.fromCodePoint(text.codePointAt(end)!));
    if (internalEllipsis) continue;
    spans.push(text.slice(start, end));
    start = end;
    i = end - 1;
  }
  if (start < text.length) spans.push(text.slice(start));
  return spans;
}

/** Optional direction is discarded as one unit; it never invalidates readable prose. */
export function validateCues(text: string, value: unknown): NarrationCue[] {
  if (!Array.isArray(value) || value.length > 8 || ambiguousBoundaries(text)) return [];
  const sentenceCount = splitSentences(text).length;
  const cues: NarrationCue[] = [];
  let previous = -1;
  for (const candidate of value) {
    if (candidate === null || typeof candidate !== 'object' || Array.isArray(candidate)) return [];
    const keys = Object.keys(candidate);
    if (keys.length !== 3 || !keys.every((key) => ['sentence', 'emotion', 'soundAfter'].includes(key))) return [];
    const { sentence, emotion, soundAfter } = candidate as Record<string, unknown>;
    if (typeof sentence !== 'number' || !Number.isInteger(sentence) || sentence <= previous || sentence < 0 || sentence >= sentenceCount) return [];
    if (emotion !== null && (typeof emotion !== 'string' || !emotions.has(emotion))) return [];
    if (soundAfter !== null && (typeof soundAfter !== 'string' || !sounds.has(soundAfter))) return [];
    cues.push({ sentence, emotion, soundAfter } as NarrationCue);
    previous = sentence;
  }
  return cues;
}

export interface NarrationPart { index: number; text: string; finalScript: string; emotion: NarrationCue['emotion']; soundAfter: NarrationCue['soundAfter'] }
export interface NarrationPlan { rulesVersion: 1; delivery: 'plain' | 'directed'; parts: NarrationPart[] }
export interface NarrationPlanInput { text: string; cues?: unknown; delivery: 'plain' | 'directed'; rulesVersion?: number }
export class NarrationPlanError extends Error {
  readonly code: string;
  constructor(code: string) { super('Narration unavailable for this text.'); this.code = code; }
}
const unsafeText = /[<>\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]|\[(?:[A-Z][A-Z0-9_]*|happy|sad|angry|fear|confused|lust|whisper|shout)\]/u;
const malformedSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;

function script(text: string, emotion: Emotion | null, sound: Sound | null): string {
  return (emotion === null ? '' : `<${emotion}>`) + text + (sound === null ? '' : ` [${sound}]`);
}
function fits(text: string): boolean { return text.length <= 500 && [...text].length <= 500; }

/** Word/clause cuts must also be extended-grapheme boundaries (including Indic and ZWJ sequences). */
function safeCut(text: string, emotion: Emotion | null): number {
  const boundaries = new Set<number>();
  const segmenter = new Intl.Segmenter('und', { granularity: 'grapheme' });
  for (const segment of segmenter.segment(text)) boundaries.add(segment.index + segment.segment.length);
  let result = 0;
  for (let index = 1; index < text.length; index++) {
    const lexical = whitespace.test(text[index - 1]) || whitespace.test(text[index]) || /[,;:—–]/u.test(text[index - 1]);
    if (!fits(script(text.slice(0, index), emotion, null))) break;
    if (lexical && boundaries.has(index) && text.slice(0, index).trim() && text.slice(index).trim()) result = index;
  }
  return result;
}

export function planNarration(input: NarrationPlanInput): NarrationPlan {
  if ((input.rulesVersion ?? 1) !== 1) throw new NarrationPlanError('STALE_RULES');
  if (input.delivery !== 'plain' && input.delivery !== 'directed') throw new NarrationPlanError('INVALID_DELIVERY');
  if (!input.text.trim()) throw new NarrationPlanError('EMPTY_TEXT');
  if (unsafeText.test(input.text) || malformedSurrogate.test(input.text)) throw new NarrationPlanError('UNSAFE_TEXT');
  const cues = input.delivery === 'directed' ? validateCues(input.text, input.cues) : [];
  const active = new Map(cues.filter((cue) => cue.emotion !== null || cue.soundAfter !== null).map((cue) => [cue.sentence, cue]));
  const delivery = active.size ? 'directed' : 'plain';
  const parts: NarrationPart[] = [];
  let previousIsPlain = false;
  // Keep each short sentence whole; only an oversized sentence earns word/clause cuts.
  for (const [index, sentence] of splitSentences(input.text).entries()) {
    const cue = active.get(index);
    const emotion = cue?.emotion ?? null;
    const sound = cue?.soundAfter ?? null;
    let remaining = sentence;
    while (remaining.length) {
      const isLast = fits(script(remaining, emotion, sound));
      const cut = isLast ? remaining.length : safeCut(remaining, emotion);
      if (!cut) throw new NarrationPlanError('NO_SAFE_SPLIT');
      const text = remaining.slice(0, cut);
      const soundAfter = isLast ? sound : null;
      const previous = parts.at(-1);
      if (!cue && previousIsPlain && previous && fits(previous.finalScript + text)) {
        previous.text += text;
        previous.finalScript += text;
      } else {
        parts.push({ index: parts.length, text, finalScript: script(text, emotion, soundAfter), emotion, soundAfter });
      }
      // A sound-only sentence is isolated even before the fragment carrying its sound.
      previousIsPlain = !cue;
      if (parts.length > 8) throw new NarrationPlanError('TOO_MANY_PARTS');
      remaining = remaining.slice(cut);
    }
  }
  return { rulesVersion: 1, delivery, parts };
}
