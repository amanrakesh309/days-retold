import { describe, expect, it } from 'vitest';
import golden from '../../../../fixtures/narration-planner-v1.json';
import { splitSentences, validateCues, planNarration } from './planner';

describe('shared sentence rules', () => {
  for (const example of golden.sentenceCases) {
    it(example.id, () => expect(splitSentences(example.text)).toEqual(example.sentences));
  }
});

describe('optional delivery cues', () => {
  const text = 'One knock. Then another.';
  it('retains a complete ascending allowlisted cue set', () => {
    const cues = [{ sentence: 0, emotion: 'angry', soundAfter: 'CRY' }, { sentence: 1, emotion: null, soundAfter: null }];
    expect(validateCues(text, cues)).toEqual(cues);
  });
  it.each([
    [{ sentence: 0, emotion: 'dance', soundAfter: null }],
    [{ sentence: 0, emotion: 'whisper', soundAfter: null }, { sentence: 0, emotion: null, soundAfter: 'SIGH' }],
    [{ sentence: 1, emotion: null, soundAfter: null }, { sentence: 0, emotion: null, soundAfter: null }],
    [{ sentence: 2, emotion: null, soundAfter: null }],
    [{ sentence: 0.5, emotion: null, soundAfter: null }],
    [{ sentence: 0, emotion: null, soundAfter: null, script: '<shout>' }],
    [{ sentence: 0, emotion: 'whisper' }],
    'untrusted',
  ])('drops malformed direction as a unit', (invalid) => {
    expect(validateCues(text, invalid)).toEqual([]);
  });
  it('drops directions when abbreviation boundaries are ambiguous', () => {
    expect(validateCues('Dr. Noor waited. It opened.', [{ sentence: 0, emotion: 'whisper', soundAfter: null }])).toEqual([]);
  });
  it('drops more than eight records', () => {
    expect(validateCues('One. '.repeat(9), Array.from({ length: 9 }, (_, sentence) => ({ sentence, emotion: null, soundAfter: null })))).toEqual([]);
  });
});

// These shared expectations catch oversize scripts, lost whitespace and leaked direction.
describe('shared complete-script plans', () => {
  for (const example of golden.planCases) {
    it(example.id, () => {
      const input = { text: example.text, cues: example.cues, delivery: example.delivery as 'plain' | 'directed', rulesVersion: example.rulesVersion };
      if ('error' in example) {
        expect(() => planNarration(input)).toThrowError(expect.objectContaining({ code: example.error }));
      } else {
        const plan = planNarration(input);
        expect(plan.delivery).toBe(example.effectiveDelivery);
        expect(plan.parts.map(({ index: _index, ...part }) => part)).toEqual(example.parts);
        expect(plan.parts.map((part) => part.text).join('')).toBe(example.text);
        for (const part of plan.parts) {
          expect(part.finalScript.length).toBeLessThanOrEqual(500);
          expect([...part.finalScript].length).toBeLessThanOrEqual(500);
        }
      }
    });
  }
});
