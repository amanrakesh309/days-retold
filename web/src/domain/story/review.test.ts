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
});
