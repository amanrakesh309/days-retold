import { describe, expect, it } from 'vitest';
import { reviewedRequest } from './review';
const context = { setting: 'A moonlit city.', alias: 'The Architect', facts: [{ kind: 'place' as const, name: 'Blue Door', fact: 'It opens at dusk.' }], recap: 'The Architect chose the Blue Door.', thread: 'Who waits behind the Blue Door?' };
describe('reviewed fantasy privacy', () => {
  it('sends comedy with only excerpt, style and language even after reviewing fantasy memory', () => {
    expect(reviewedRequest('A fictional day.', 'comedy', 'hi-IN', context, [])).toEqual({ excerpt: 'A fictional day.', style: 'comedy', language: 'hi-IN' });
  });
  it('omits withheld names and blocks them in every outgoing text field', () => {
    expect(() => reviewedRequest('The Blue Door opened.', 'fantasy', 'en-IN', { setting: 'A moonlit city.' }, ['Blue Door'])).toThrow();
    expect(() => reviewedRequest('A day.', 'fantasy', 'en-IN', { setting: 'A city.', nameHint: 'Blue Door' }, ['Blue Door'])).toThrow();
    expect(reviewedRequest('A fictional day.', 'fantasy', 'en-IN', { setting: 'A moonlit city.' }, ['Blue Door'])).toEqual({ excerpt: 'A fictional day.', style: 'fantasy', language: 'en-IN', context: { setting: 'A moonlit city.' } });
  });
  it('requires explicit reviewed intent and blocks a withheld name inside the requirement', () => {
    const selected = { setting: 'A city.', requiredDetail: { kind: 'place' as const, name: 'Blue Door' } };
    expect(() => reviewedRequest('The Blue Door opened.', 'fantasy', 'en-IN', selected, ['Blue Door'])).toThrow('A withheld name is still in the outgoing material.');
    expect(reviewedRequest('The Blue Door opened.', 'fantasy', 'en-IN', selected, [])).toMatchObject({ context: selected });
    expect(reviewedRequest('A quiet fictional day.', 'comedy', 'en-IN', selected, ['Blue Door'])).toEqual({ excerpt: 'A quiet fictional day.', style: 'comedy', language: 'en-IN' });
  });
  it.each([
    ['padded fact', ' Blue Door ', 'Blue Door opened.'],
    ['NFKC padded fact', '\u00a0ＢＬＵＥ\u00a0ＤＯＯＲ\u3000', 'He chose the blue door.'],
    ['padded alias', ' The Architect ', 'THE ARCHITECT waited.'],
    ['NFKC padded alias', '\u3000ＴＨＥ\u00a0ＡＲＣＨＩＴＥＣＴ\u00a0', 'the architect waited.'],
  ])('blocks a %s at a prose boundary without requiring the stored padding', (_label, withheld, excerpt) => {
    expect(() => reviewedRequest(excerpt, 'fantasy', 'en-IN', { setting: 'A moonlit city.' }, [withheld])).toThrow('A withheld name is still in the outgoing material.');
  });
  it.each([
    ['setting', { setting: 'blue door.' }],
    ['alias', { setting: 'A city.', alias: 'BLUE DOOR' }],
    ['recap', { setting: 'A city.', recap: 'blue door returned.' }],
    ['thread', { setting: 'A city.', thread: 'Who opened BLUE DOOR?' }],
    ['name correction', { setting: 'A city.', nameHint: 'Blue Door' }],
    ['fact name', { setting: 'A city.', facts: [{ kind: 'place' as const, name: 'blue door', fact: 'It waits.' }] }],
    ['fact description', { setting: 'A city.', facts: [{ kind: 'object' as const, name: 'Bell', fact: 'It waits at the Blue Door.' }] }],
  ])('blocks a normalized padded withheld name in the outgoing %s', (_label, outgoing) => {
    expect(() => reviewedRequest('A fictional day.', 'fantasy', 'en-IN', outgoing, ['\u00a0ＢＬＵＥ\u00a0ＤＯＯＲ\u3000'])).toThrow('A withheld name is still in the outgoing material.');
  });
  it('normalizes comparison values only and preserves the exact reviewed text and context', () => {
    const excerpt = '\u00a0 A fictional day. \u3000';
    const outgoing = { setting: '  A moonlit city.\u00a0', nameHint: '  The Keeper.  ' };
    const original = structuredClone(outgoing);
    expect(reviewedRequest(excerpt, 'fantasy', 'en-IN', outgoing, ['\u00a0ＢＬＵＥ\u00a0ＤＯＯＲ\u3000', '  ', '\u00a0'])).toEqual({ excerpt, style: 'fantasy', language: 'en-IN', context: original });
    expect(outgoing).toEqual(original);
  });
});
