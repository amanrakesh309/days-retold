import { describe, expect, it } from 'vitest';
import cases from '../../../fixtures/story-quality-v1.json';
import type { StoryRequest } from '../../../contracts/api';
import { validateStoryForRequest } from './stories';

describe('reviewed story response quality', () => {
  it.each(cases.cases)('$id', test => {
    const request = test.request as unknown as StoryRequest;
    if (test.error === null) {
      expect(validateStoryForRequest(test.response, request)).toEqual(test.response);
    } else {
      let failure: unknown;
      try { validateStoryForRequest(test.response, request); } catch (caught) { failure = caught; }
      expect(failure).toMatchObject({ status: 502, response: { code: test.error, retryable: false } });
      expect(String(failure)).not.toContain(test.response.scene);
    }
  });
});
