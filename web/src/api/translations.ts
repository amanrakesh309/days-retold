import { isLanguage, nativeTitle } from '../../../contracts/languages';
import type { RuntimeMode, TranslationRequest } from '../../../contracts/api';
import { ApiRequestError, csrfHeaders, sessionReviewError } from './client';
export interface TranslationResult { text: string; title?: string; provider: string; model: string; operationId: string }
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const unsafe = /[<>\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]|\[(?:LAUGH|CRY|SIGH|COUGH|happy|sad|angry|fear|confused|lust|whisper|shout)\]/iu;
const malformed = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;
function text(value: unknown, max = 1000): value is string { return typeof value === 'string' && Boolean(value.trim()) && [...value].length <= max && !unsafe.test(value) && !malformed.test(value); }
function invalid(code = 'INVALID_TRANSLATION_RESPONSE', status = 502) { return new ApiRequestError(status, { code, message: 'The translation could not be used. Your original story is still here.', retryable: false, operationId: '' }); }
/** Only the displayed title, scene, matching names and language pair cross this boundary. */
export async function translateScene(request: TranslationRequest, mode: RuntimeMode, operationId: string, signal?: AbortSignal): Promise<TranslationResult> {
  if (!object(request) || Object.keys(request).some(key => !['title', 'text', 'preserveNames', 'sourceLanguage', 'targetLanguage'].includes(key)) || !text(request.text)
    || (request.title !== undefined && !text(request.title, 80))
    || (request.preserveNames !== undefined && (!Array.isArray(request.preserveNames) || request.preserveNames.length > 8 || new Set(request.preserveNames).size !== request.preserveNames.length || request.preserveNames.some(name => !text(name, 80) || !(request.text.includes(name) || request.title?.includes(name)))))
    || !isLanguage(request.sourceLanguage) || !isLanguage(request.targetLanguage) || request.sourceLanguage === request.targetLanguage) throw invalid('INVALID_TRANSLATION_REQUEST', 422);
  const controller = new AbortController(); let timedOut = false;
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort(); else signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, request.title === undefined ? 20_000 : 40_000);
  try {
    const response = await fetch('/api/v1/translations', { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Expected-Mode': mode, 'Idempotency-Key': operationId, ...csrfHeaders() }, body: JSON.stringify(request), credentials: 'same-origin', cache: 'no-store', signal: controller.signal });
    if (response.status === 401 || response.status === 403) throw sessionReviewError(response.status, operationId);
    const value: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      if (object(value) && typeof value.code === 'string' && typeof value.message === 'string' && typeof value.retryable === 'boolean' && typeof value.operationId === 'string') throw new ApiRequestError(response.status, value as unknown as { code: string; message: string; retryable: boolean; operationId: string });
      throw invalid();
    }
    const provider = mode === 'sarvam' ? 'sarvam' : 'fixture'; const model = mode === 'sarvam' ? 'mayura:v1' : 'fixture-v1';
    if (!object(value) || Object.keys(value).some(key => !['text', 'title'].includes(key)) || !text(value.text, 4000)
      || (request.title === undefined ? value.title !== undefined : !text(value.title, 240))
      || response.headers.get('X-Provider') !== provider || response.headers.get('X-Model') !== model || response.headers.get('X-Operation-Id') !== operationId || !['mock', 'local', 'sarvam'].includes(mode)) throw invalid();
    if (request.title !== undefined && !nativeTitle(value.title as string, request.targetLanguage, request.preserveNames)) throw invalid();
    const occurrences = (passage: string, name: string) => passage.split(name).length - 1;
    for (const name of request.preserveNames ?? []) if (occurrences(request.text, name) !== occurrences(value.text, name)
      || (request.title !== undefined && occurrences(request.title, name) !== occurrences(value.title as string, name))) throw invalid();
    return { text: value.text, ...(value.title !== undefined ? { title: value.title as string } : {}), provider, model, operationId };
  } catch (error) {
    if (timedOut) throw new ApiRequestError(504, { code: 'TRANSLATION_TIMEOUT', message: 'The translation took too long. Your original story is still here.', retryable: true, operationId });
    throw error;
  } finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort); }
}
