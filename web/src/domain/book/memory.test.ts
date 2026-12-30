import { describe, expect, it } from 'vitest';
import { previewMemory, proposeMemory } from './memory';
import type { MemorySnapshot, Take } from '../../storage/models';
const memory: MemorySnapshot = { bookTitle: 'The City', alias: 'The Architect', facts: [{ id: 'door-id', kind: 'place', name: 'Blue Door', fact: 'It opens at dusk.' }], recap: 'A door was found.', thread: 'Who waits?' };
const take: Take = { diaryId: 'diary', takeId: 'take', entryId: 'entry', sourceRevision: 1, reviewedExcerpt: 'A fictional day.', reviewedContext: { setting: 'A city.' }, style: 'fantasy', baseBookRevision: 0, language: 'en-IN', title: 'A Door', scene: 'The Architect waited at the Blue Door.', proposal: { bookTitle: 'The City', alias: 'The Architect', detail: { kind: 'place', name: 'Blue Door', fact: 'It answered a knock.' }, recap: 'The door answered.', thread: null }, provider: 'fixture', model: 'fixture-v1' };
describe('approved memory decisions', () => {
  it('requires missing first identity to be supplied without generating again', () => {
    const missing = { ...take, proposal: { ...take.proposal!, bookTitle: null, alias: null } };
    const decision = proposeMemory(missing, null);
    expect(() => previewMemory(missing, null, decision)).toThrow('IDENTITY_REQUIRED');
    expect(previewMemory(missing, null, { ...decision, bookTitle: 'A New City', alias: 'The Writer' })).toMatchObject({ bookTitle: 'A New City', alias: 'The Writer' });
  });
  it('keeps established identity and updates the matching fact stable ID', () => {
    const next = previewMemory(take, memory, { ...proposeMemory(take, memory), bookTitle: 'Forged title', alias: 'Forged alias' });
    expect(next).toEqual({ bookTitle: 'The City', alias: 'The Architect', facts: [{ id: 'door-id', kind: 'place', name: 'Blue Door', fact: 'It answered a knock.' }], recap: 'The door answered.', thread: null });
    expect(memory.facts[0].fact).toBe('It opens at dusk.');
  });
  it('requires a replacement or skip for a fourth approved fact', () => {
    const full: MemorySnapshot = { ...memory, facts: [...memory.facts, { id: 'lamp', kind: 'object', name: 'Lamp', fact: 'It glows.' }, { id: 'boat', kind: 'object', name: 'Boat', fact: 'It floats.' }] };
    const next: Take = { ...take, proposal: { ...take.proposal!, detail: { kind: 'person', name: 'The Keeper', fact: 'The Keeper listened.' } } };
    const decision = { ...proposeMemory(next, full), includeDetail: true };
    expect(() => previewMemory(next, full, decision)).toThrow('FACT_LIMIT');
    expect(previewMemory(next, full, { ...decision, replaceFactId: 'lamp' }, 'new-local-id').facts).toEqual([full.facts[0], { id: 'lamp', kind: 'person', name: 'The Keeper', fact: 'The Keeper listened.' }, full.facts[2]]);
    expect(previewMemory(next, full, { ...decision, includeDetail: false }).facts).toEqual(full.facts);
  });
  it('rejects direction markup and forged replacement IDs', () => {
    expect(() => previewMemory(take, null, { ...proposeMemory(take, null), recap: '<whisper>Secret' })).toThrow('INVALID_MEMORY');
    expect(() => previewMemory(take, memory, { ...proposeMemory(take, memory), replaceFactId: 'unapproved-id' })).toThrow('INVALID_MEMORY');
  });
  it('archives a reviewed resolution without mutating the accepted snapshot and caps closed history at three', () => {
    const earlier = { ...memory, resolvedThreads: ['Where is the key?', 'Which route?', 'Where is the gate?'] };
    const resolved = { ...take, reviewedContext: { setting: 'A city.', thread: memory.thread! }, proposal: { ...take.proposal!, resolvesPreviousThread: true } };
    const decision = proposeMemory(resolved, earlier);
    expect(decision.resolvePreviousThread).toBe(true);
    expect(previewMemory(resolved, earlier, decision).resolvedThreads).toEqual(['Which route?', 'Where is the gate?', 'Who waits?']);
    expect(earlier.resolvedThreads).toEqual(['Where is the key?', 'Which route?', 'Where is the gate?']);
    expect(previewMemory(resolved, earlier, { ...decision, resolvePreviousThread: false }).resolvedThreads).toEqual(earlier.resolvedThreads);
  });
  it('does not infer resolution when the previous thread was omitted and rejects a closed active question', () => {
    const resolved = { ...take, proposal: { ...take.proposal!, resolvesPreviousThread: true } };
    expect(proposeMemory(resolved, memory).resolvePreviousThread).toBe(false);
    expect(() => previewMemory(resolved, memory, { ...proposeMemory(resolved, memory), thread: memory.thread, resolvePreviousThread: true })).toThrow('INVALID_MEMORY');
    expect(() => previewMemory(take, { ...memory, resolvedThreads: ['Where is the key?'] }, { ...proposeMemory(take, memory), thread: 'WHERE IS THE   KEY?' })).toThrow('INVALID_MEMORY');
    expect(() => previewMemory(take, null, { ...proposeMemory(take, null), resolvePreviousThread: true })).toThrow('INVALID_MEMORY');
  });
});
