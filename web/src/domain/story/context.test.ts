import { expect, it } from 'vitest';
import { sceneEnding, approvedFantasyContext } from './context';
import { reviewedRequest } from './review';

it('takes only the final accepted sentence, bounds Unicode code points and keeps the original exact', () => {
  expect(sceneEnding('The door opened. It stayed open.')).toBe('It stayed open.');
  expect(sceneEnding('एक दृश्य। दरवाज़ा खुला रहा।')).toBe('दरवाज़ा खुला रहा।');
  expect(sceneEnding('“Wait.” The lamp stayed lit.')).toBe('The lamp stayed lit.');
  expect(Array.from(sceneEnding('😀'.repeat(170)))).toHaveLength(160);
  expect(sceneEnding('An unfinished ending')).toBe('An unfinished ending');
});

it('does not send an ending without accepted memory, and includes it in withheld-name checks', () => {
  expect(approvedFantasyContext('A city.', null, [], 'The Blue Door stayed open.')).toEqual({ setting: 'A city.' });
  expect(() => reviewedRequest('A knock.', 'fantasy', 'en-IN', {
    setting: 'A city.', lastSceneEnding: 'The Blue Door stayed open.',
  }, ['Blue Door'])).toThrow();
});
