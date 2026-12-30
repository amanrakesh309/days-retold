import { isLanguage, isSpeechLanguage } from '../../../contracts/languages';
import { isLocalStoryModel } from '../../../contracts/local-story-models';
import type { Capabilities, ApiError as ApiErrorResponse } from '../../../contracts/api';

export class ApiRequestError extends Error {
  constructor(public readonly status: number, public readonly response: ApiErrorResponse) {
    super(response.message);
    this.name = 'ApiRequestError';
  }
}

// Session material stays in memory; legacy fixture capabilities may have no token.
let csrfToken: string | null = null;
export function csrfHeaders(): Record<string, string> {
  return csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {};
}
export function sessionReviewError(status: number, operationId = ''): ApiRequestError {
  csrfToken = null;
  return new ApiRequestError(status, { code: 'SESSION_REVIEW_REQUIRED', message: 'Your session changed or access is unavailable. Refresh the page and review the action before sending again. Your writing stays available.', retryable: false, operationId });
}

function safeError(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.code === 'string' && typeof item.message === 'string'
    && typeof item.retryable === 'boolean' && typeof item.operationId === 'string';
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validLanguageSupport(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isObject(value) || Object.keys(value).sort().join(',') !== 'narrations,stories,transcriptions,translations') return false;
  return ['stories','translations','narrations','transcriptions'].every(key => {
    const languages=value[key]; return Array.isArray(languages) && languages.length <= (key === 'transcriptions' ? 23 : 11)
      && new Set(languages).size === languages.length && languages.every(key === 'transcriptions' ? isSpeechLanguage : isLanguage);
  });
}

function isCapabilities(value: unknown): value is Capabilities {
  if (!isObject(value) || !isObject(value.story) || !isObject(value.narration)) return false;
  const story = value.story;
  const narration = value.narration;
  return value.schemaVersion === 1
    && typeof value.serverProfile === 'string' && ['mock', 'local', 'sarvam'].includes(value.serverProfile)
    && typeof value.mode === 'string' && ['mock', 'local', 'sarvam', 'restricted'].includes(value.mode)
    && Array.isArray(value.allowedOperations) && value.allowedOperations.every((item) => typeof item === 'string')
    && Array.isArray(value.languages) && value.languages.every(isLanguage) && validLanguageSupport(value.languageSupport)
    && (value.csrfToken === null || (typeof value.csrfToken === 'string' && value.csrfToken.length > 0 && value.csrfToken.length <= 4096 && !/[^\x21-\x7E]/u.test(value.csrfToken)))
    && (value.access === undefined || (isObject(value.access) && typeof value.access.operatorLoginAvailable === 'boolean' && typeof value.access.authenticated === 'boolean'
      && (value.access.displayName === undefined || value.access.displayName === null || (typeof value.access.displayName === 'string' && value.access.displayName.length <= 200))))
    && (value.mode !== 'sarvam' || (value.serverProfile === 'sarvam' && isObject(value.access)
      && (value.access.authenticated === true || (value.allowedOperations.length === 1 && value.allowedOperations[0] === 'transcriptions'
        && story.provider === 'disabled' && story.available === false && narration.paidAvailable === false))))
    && typeof story.provider === 'string' && ['fixture', 'ollama', 'sarvam', 'disabled'].includes(story.provider)
    && typeof story.model === 'string' && typeof story.available === 'boolean'
    && (value.serverProfile !== 'local' || (story.provider === 'ollama' && isLocalStoryModel(story.model)))
    && narration.capabilitiesVersion === 1 && typeof narration.model === 'string' && narration.model.length > 0 && narration.model.length <= 100
    && (narration.provider === undefined || ['fixture', 'disabled', 'sarvam'].includes(narration.provider as string))
    && (narration.fixtureAvailable === undefined || typeof narration.fixtureAvailable === 'boolean')
    && ['paidAvailable', 'cachedReplayAvailable', 'directionEnabled'].every((key) => typeof narration[key] === 'boolean')
    && narration.rulesVersion === 1 && narration.maxPartCharacters === 500 && narration.maxParts === 8
    && (narration.codec === null || typeof narration.codec === 'string')
    && Array.isArray(narration.voices) && narration.voices.every((voice) => isObject(voice)
      && typeof voice.id === 'string' && typeof voice.label === 'string' && isLanguage(voice.language))
    && isObject(narration.defaults) && ['fantasy', 'comedy'].every((key) => {
      const item = (narration.defaults as Record<string, unknown>)[key];
      return item === null || typeof item === 'string';
    });
}

/** Same-origin contract boundary. Reading capabilities never submits diary material. */
export async function getCapabilities(signal?: AbortSignal): Promise<Capabilities> {
  const response = await fetch('/api/v1/capabilities', {
    method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store', credentials: 'same-origin', signal,
  });
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    csrfToken = null;
    throw new ApiRequestError(response.status, safeError(json) ? json : {
      code: 'SERVICE_UNAVAILABLE', message: 'The service is unavailable. Please try again later.', retryable: true, operationId: '',
    });
  }
  if (!isCapabilities(json)) {
    csrfToken = null;
    throw new ApiRequestError(502, { code: 'INVALID_RESPONSE', message: 'The service returned an unsupported response.', retryable: false, operationId: '' });
  }
  csrfToken = json.csrfToken;
  return json;
}
