import { isLanguage } from '../../../contracts/languages';
import { defaultLocalStoryModel, isLocalStoryModel } from '../../../contracts/local-story-models';
import { DIARY_TEXT_LIMIT, WORLD_SETTING_LIMIT } from '../domain/input-limits';
import type { Fact, RuntimeMode, StoryRequest, StoryResponse, StoryStyle } from '../../../contracts/api';
import { ApiRequestError, csrfHeaders, sessionReviewError } from './client';
import { validateCues } from '../domain/narration/planner';
import { storyQualityIssue } from '../domain/story/quality';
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
  else if (!object(proposal) || !keys(proposal, ['bookTitle', 'alias', 'detail', 'recap', 'thread', 'resolvesPreviousThread'])
    || !nullableText(proposal.bookTitle, 80) || !nullableText(proposal.alias, 80)
    || !(proposal.detail === null || fact(proposal.detail)) || !cleanText(proposal.recap, 240)
    || !(proposal.thread === null || cleanText(proposal.thread, 160))
    || (Object.hasOwn(proposal, 'resolvesPreviousThread') && typeof proposal.resolvesPreviousThread !== 'boolean')) throw invalidResponse();
  return { title: value.title as string, scene: value.scene as string, proposal: proposal as StoryResponse['proposal'], cues: validateCues(value.scene as string, value.cues) };
}
/** A requested detail is checked before any saved take can be replaced. Never repair a model omission. */
export function validateStoryForRequest(value: unknown, request: StoryRequest): StoryResponse {
  validateStoryRequest(request);
  const response = validateStoryResponse(value, request.style);
  const required = request.style === 'fantasy' ? request.context.requiredDetail : undefined;
  if (required) {
    const detail = response.proposal?.detail;
    if (!detail || detail.kind !== required.kind || detail.name !== required.name || !response.scene.includes(required.name) || !/[\p{L}\p{N}]/u.test(detail.fact)) {
      throw new ApiRequestError(502, { code: 'STORY_REQUIREMENT_UNMET', message: 'The story did not include the named detail you asked to keep. Your saved entry and earlier retelling are still here.', retryable: false, operationId: '' });
    }
  }
  const issue = storyQualityIssue(response, request);
  if (issue) {
    const message = issue === 'STORY_RECAP_UNCHANGED' ? 'The story repeated the previous chapter’s recap.'
      : issue === 'STORY_CUE_TEXT_UNEXPECTED' ? 'Voice directions appeared in the story text.'
      : issue === 'STORY_LANGUAGE_MISMATCH' ? 'The story title did not use the Hindi you selected.'
      : issue === 'STORY_MEANING_CHANGED' ? 'The story did not preserve the past-tense meaning of your excerpt.'
      : issue === 'STORY_OPENING_REPEATED' ? 'The story repeated a recent chapter opening.'
      : issue === 'STORY_THREAD_REOPENED' ? 'The story reopened a resolved thread.'
      : issue === 'STORY_MEMORY_UNUSABLE' ? 'The story returned an unusable memory note.'
      : issue === 'STORY_THREAD_RESOLUTION_INVALID' ? 'The proposed thread resolution needs review.'
      : 'The comedy added a duration outside your reviewed excerpt.';
    throw new ApiRequestError(502, { code: issue, message: `${message} Your saved entry and earlier retelling are still here.`, retryable: false, operationId: '' });
  }
  return response;
}
export function validateStoryRequest(request: StoryRequest): void {
  const value = request as unknown as Record<string, unknown>;
  let message = 'Review the excerpt and visible story details before creating the story.';
  let valid = object(value) && keys(value, ['excerpt', 'style', 'language', 'context']) && text(value.excerpt, DIARY_TEXT_LIMIT, true)
    && ['fantasy', 'comedy'].includes(value.style as string) && isLanguage(value.language);
  if (value.style === 'comedy') valid = valid && !Object.hasOwn(value, 'context');
  else {
    const context = value.context;
    valid = valid && object(context) && keys(context, ['setting', 'alias', 'facts', 'recap', 'thread', 'nameHint', 'requiredDetail', 'recentChapters', 'resolvedThreads', 'lastSceneEnding']) && text(context.setting, WORLD_SETTING_LIMIT, true)
      && ['alias', 'nameHint'].every(key => !Object.hasOwn(context, key) || text(context[key], 80, true))
      && (!Object.hasOwn(context, 'recap') || text(context.recap, 240)) && (!Object.hasOwn(context, 'thread') || text(context.thread, 160))
      && (!Object.hasOwn(context, 'facts') || (Array.isArray(context.facts) && context.facts.length <= 3 && context.facts.every(item => object(item) && keys(item, ['kind', 'name', 'fact']) && ['person', 'place', 'object'].includes(item.kind as string) && text(item.name, 80, true) && text(item.fact, 160, true))))
      && (!Object.hasOwn(context, 'recentChapters') || (Array.isArray(context.recentChapters) && context.recentChapters.length <= 3 && context.recentChapters.every(item => object(item) && keys(item, ['title', 'opening']) && text(item.title, 80, true) && text(item.opening, 160, true))))
      && (!Object.hasOwn(context, 'lastSceneEnding') || text(context.lastSceneEnding, 160, false))
      && (!Object.hasOwn(context, 'resolvedThreads') || (Array.isArray(context.resolvedThreads) && context.resolvedThreads.length <= 3 && context.resolvedThreads.every(item => text(item, 160, true))));
    if (valid && object(context) && Object.hasOwn(context, 'requiredDetail')) {
      const required = context.requiredDetail;
      valid = object(required) && keys(required, ['kind', 'name']) && ['person', 'place', 'object'].includes(required.kind as string) && cleanText(required.name, 80, true);
      if (valid && object(required)) {
        const selected = Array.isArray(context.facts) && context.facts.some(item => object(item) && item.name === required.name && item.kind === required.kind);
        const conflicting = Array.isArray(context.facts) && context.facts.some(item => object(item) && item.name === required.name && item.kind !== required.kind);
        valid = ((value.excerpt as string).includes(required.name as string) || selected) && !conflicting && (!Object.hasOwn(context, 'nameHint') || context.nameHint === required.name);
        if (Object.hasOwn(context, 'nameHint') && context.nameHint !== required.name) message = 'The name correction and the name to keep must match before creating this story.';
        else if (conflicting) message = 'Use the same kind as the included approved detail.';
        else message = 'Use an exact name from your excerpt or an included approved detail.';
      }
    }
  }
  if (!valid) throw new ApiRequestError(422, { code: 'INVALID_STORY_REQUEST', message, retryable: false, operationId: '' });
}
/** Match the reviewed model on response; the request cannot select a model or provider destination. */
export async function createStory(request: StoryRequest, mode: RuntimeMode, operationId: string, signal?: AbortSignal, reviewedModel = defaultLocalStoryModel): Promise<StoryResult> {
  validateStoryRequest(request);
  if (mode === 'local' && !isLocalStoryModel(reviewedModel)) throw invalidResponse();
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
  const expected = mode === 'mock' ? ['fixture', 'fixture-v1'] : mode === 'local' ? ['ollama', reviewedModel] : mode === 'sarvam' ? ['sarvam', 'sarvam-105b'] : null;
  if (returnedId !== operationId || !expected || provider !== expected[0] || model !== expected[1]) throw invalidResponse();
  return { story: validateStoryForRequest(value, request), provider: provider!, model: model!, operationId: returnedId };
  } catch (error) {
    if (timedOut) throw new ApiRequestError(504, { code: 'STORY_TIMEOUT', message: 'The story took too long. Your entry and earlier retelling are still here. You can try again.', retryable: true, operationId });
    throw error;
  } finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort); }
}
