import type { Fact, RuntimeMode, StoryRequest, StoryResponse, StoryStyle } from '../../../contracts/api';
import { ApiRequestError, csrfHeaders, sessionReviewError } from './client';
import { validateCues } from '../domain/narration/planner';
export interface StoryResult { story: StoryResponse; provider: string; model: string; operationId: string }
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const keys = (value: Record<string, unknown>, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key));
const text = (value: unknown, max: number, required = false): value is string => typeof value === 'string' && Array.from(value).length <= max && !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value) && (!required || value.trim().length > 0);
const control = /[<>]|\[(?:LAUGH|CRY|SIGH|COUGH|happy|sad|angry|fear|confused|lust|whisper|shout)\]|[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/iu;
const cleanText = (value: unknown, max: number, required = false) => text(value, max, required) && !control.test(value);
const nullableText = (value: unknown, max: number) => value === null || cleanText(value, max, true);
function fact(value: unknown): value is Fact {
  return object(value) && keys(value, ['kind', 'name', 'fact']) && ['person', 'place', 'object'].includes(value.kind as string)
    && cleanText(value.name, 80, true) && cleanText(value.fact, 160, true);
}
function invalidResponse(): ApiRequestError { return new ApiRequestError(502, { code: 'INVALID_RESPONSE', message: 'The story did not finish in a usable form. Your saved entry and earlier retelling are still here.', retryable: true, operationId: '' }); }
/** Independent core validation: optional directions cannot make valid prose disappear. */
export function validateStoryResponse(value: unknown, style: StoryStyle): StoryResponse {
  if (!object(value) || !keys(value, ['title', 'scene', 'cues', 'proposal']) || !cleanText(value.title, 80, true) || !cleanText(value.scene, 800, true)) throw invalidResponse();
  const proposal = value.proposal;
  if (style === 'comedy') { if (proposal !== null) throw invalidResponse(); }
  else if (!object(proposal) || !keys(proposal, ['bookTitle', 'alias', 'detail', 'recap', 'thread'])
    || !nullableText(proposal.bookTitle, 80) || !nullableText(proposal.alias, 80)
    || !(proposal.detail === null || fact(proposal.detail)) || !cleanText(proposal.recap, 240)
    || !(proposal.thread === null || cleanText(proposal.thread, 160))) throw invalidResponse();
  return { title: value.title as string, scene: value.scene as string, proposal: proposal as StoryResponse['proposal'], cues: validateCues(value.scene as string, value.cues) };
}
export function validateStoryRequest(request: StoryRequest): void {
  const value = request as unknown as Record<string, unknown>;
  let valid = object(value) && keys(value, ['excerpt', 'style', 'language', 'context']) && text(value.excerpt, 2000, true)
    && ['fantasy', 'comedy'].includes(value.style as string) && ['en-IN', 'hi-IN'].includes(value.language as string);
  if (value.style === 'comedy') valid = valid && !Object.hasOwn(value, 'context');
  else {
    const context = value.context;
    valid = valid && object(context) && keys(context, ['setting', 'alias', 'facts', 'recap', 'thread', 'nameHint']) && text(context.setting, 240, true)
      && ['alias', 'nameHint'].every(key => !Object.hasOwn(context, key) || text(context[key], 80, true))
      && (!Object.hasOwn(context, 'recap') || text(context.recap, 240)) && (!Object.hasOwn(context, 'thread') || text(context.thread, 160))
      && (!Object.hasOwn(context, 'facts') || (Array.isArray(context.facts) && context.facts.length <= 3 && context.facts.every(item => object(item) && keys(item, ['kind', 'name', 'fact']) && ['person', 'place', 'object'].includes(item.kind as string) && text(item.name, 80, true) && text(item.fact, 160, true))));
  }
  if (!valid) throw new ApiRequestError(422, { code: 'INVALID_STORY_REQUEST', message: 'Review the excerpt and visible story details before creating the story.', retryable: false, operationId: '' });
}
/** The caller supplies only an action ID and reviewed effective mode, never a provider destination. */
export async function createStory(request: StoryRequest, mode: RuntimeMode, operationId: string, signal?: AbortSignal): Promise<StoryResult> {
  validateStoryRequest(request);
  const controller = new AbortController(); let timedOut = false;
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort(); else signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, mode === 'sarvam' ? 30000 : 60000);
  try {
  const response = await fetch('/api/v1/stories', { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Expected-Mode': mode, 'Idempotency-Key': operationId, ...csrfHeaders() }, body: JSON.stringify(request), cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
  if (response.status === 401 || response.status === 403) throw sessionReviewError(response.status, operationId);
  const value: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = object(value) && typeof value.code === 'string' && typeof value.message === 'string' && typeof value.retryable === 'boolean' && typeof value.operationId === 'string' ? value as unknown as { code: string; message: string; retryable: boolean; operationId: string } : { code: 'SERVICE_UNAVAILABLE', message: 'Your entry is saved. You can try the story again later.', retryable: true, operationId };
    throw new ApiRequestError(response.status, error);
  }
  const provider = response.headers.get('X-Provider'); const model = response.headers.get('X-Model'); const returnedId = response.headers.get('X-Operation-Id');
  const expected = mode === 'mock' ? ['fixture', 'fixture-v1'] : mode === 'local' ? ['ollama', 'qwen3:8b'] : mode === 'sarvam' ? ['sarvam', 'sarvam-105b'] : null;
  if (returnedId !== operationId || !expected || provider !== expected[0] || model !== expected[1]) throw invalidResponse();
  return { story: validateStoryResponse(value, request.style), provider: provider!, model: model!, operationId: returnedId };
  } catch (error) {
    if (timedOut) throw new ApiRequestError(504, { code: 'STORY_TIMEOUT', message: 'The story took too long. Your entry and earlier retelling are still here. You can try again.', retryable: true, operationId });
    throw error;
  } finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort); }
}
