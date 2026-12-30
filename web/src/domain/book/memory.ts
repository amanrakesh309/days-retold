import type { MemorySnapshot, Take } from '../../storage/models';

export interface MemoryDecision {
  bookTitle: string;
  alias: string;
  includeDetail: boolean;
  replaceFactId: string | null;
  recap: string;
  thread: string | null;
  resolvePreviousThread?: boolean;
}
export class MemoryReviewError extends Error {
  constructor(public readonly code: 'INVALID_MEMORY' | 'FACT_LIMIT' | 'IDENTITY_REQUIRED') { super(code); this.name = 'MemoryReviewError'; }
}
function invalid(): never { throw new MemoryReviewError('INVALID_MEMORY'); }
function clean(value: unknown, max: number, empty = false): string {
  if (typeof value !== 'string' || (!empty && !value.trim()) || [...value].length > max
    || /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)
    || /\[(?:[A-Z][A-Z0-9_]*|happy|sad|angry|fear|confused|lust|whisper|shout)\]/u.test(value)) return invalid();
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(++index); if (!(next >= 0xdc00 && next <= 0xdfff)) return invalid();
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return invalid();
  }
  return value;
}
function normalized(value: string) { return value.normalize('NFKC').toLocaleLowerCase().trim(); }
function threadKey(value: string) { return value.normalize('NFKC').replace(/\s+/gu, ' ').trim().toLowerCase(); }
export function proposeMemory(take: Take, memory: MemorySnapshot | null): MemoryDecision {
  return { bookTitle: memory?.bookTitle ?? take.proposal?.bookTitle ?? '', alias: memory?.alias ?? take.proposal?.alias ?? '',
    includeDetail: Boolean(take.proposal?.detail), replaceFactId: null, recap: take.proposal?.recap ?? '', thread: take.proposal?.thread ?? null,
    resolvePreviousThread: Boolean(memory?.thread && take.reviewedContext?.thread === memory.thread && take.proposal?.resolvesPreviousThread) };
}
/** Preview uses a placeholder ID. Only the repository assigns an ID to a committed new detail. */
export function previewMemory(take: Take, memory: MemorySnapshot | null, decision: MemoryDecision, newFactId = 'preview-new-detail'): MemorySnapshot {
  if (take.style !== 'fantasy' || !take.proposal || !decision || typeof decision.includeDetail !== 'boolean') return invalid();
  clean(take.title, 80); clean(take.scene, 800);
  if (!memory && (!decision.bookTitle?.trim() || !decision.alias?.trim())) throw new MemoryReviewError('IDENTITY_REQUIRED');
  const bookTitle = clean(memory?.bookTitle ?? decision.bookTitle, 80), alias = clean(memory?.alias ?? decision.alias, 80);
  const facts = (memory?.facts ?? []).map(fact => {
    if (!fact.id || !['person', 'place', 'object'].includes(fact.kind)) return invalid();
    return { id: fact.id, kind: fact.kind, name: clean(fact.name, 80), fact: clean(fact.fact, 160) };
  });
  if (facts.length > 3 || new Set(facts.map(fact => fact.id)).size !== facts.length) return invalid();
  if (decision.replaceFactId !== null && !facts.some(fact => fact.id === decision.replaceFactId)) return invalid();
  const detail = take.proposal.detail;
  if (decision.includeDetail && detail) {
    if (!['person', 'place', 'object'].includes(detail.kind)) return invalid();
    const checked = { kind: detail.kind, name: clean(detail.name, 80), fact: clean(detail.fact, 160) };
    const matching = facts.findIndex(fact => fact.kind === checked.kind && normalized(fact.name) === normalized(checked.name));
    const replacement = decision.replaceFactId === null ? matching : facts.findIndex(fact => fact.id === decision.replaceFactId);
    if (matching >= 0 && replacement >= 0 && matching !== replacement) return invalid();
    if (replacement >= 0) facts[replacement] = { id: facts[replacement].id, ...checked };
    else {
      if (facts.length >= 3) throw new MemoryReviewError('FACT_LIMIT');
      if (!newFactId || facts.some(fact => fact.id === newFactId)) return invalid();
      facts.push({ id: newFactId, ...checked });
    }
  }
  const thread = decision.thread === null ? null : clean(decision.thread, 160, true);
  const resolved = (memory?.resolvedThreads ?? []).map(value => clean(value, 160));
  if (resolved.length > 3 || (decision.resolvePreviousThread !== undefined && typeof decision.resolvePreviousThread !== 'boolean')) return invalid();
  if (decision.resolvePreviousThread) {
    if (!memory?.thread || (thread && threadKey(thread) === threadKey(memory.thread))) return invalid();
    if (!resolved.some(value => threadKey(value) === threadKey(memory.thread!))) resolved.push(clean(memory.thread, 160));
  }
  const resolvedThreads = resolved.slice(-3);
  if (thread && resolvedThreads.some(value => threadKey(value) === threadKey(thread))) return invalid();
  return { bookTitle, alias, facts, recap: clean(decision.recap, 240, true), thread,
    ...(resolvedThreads.length ? { resolvedThreads } : {}) };
}
