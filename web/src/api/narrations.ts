import { isLanguage } from '../../../contracts/languages';
import type { NarrationRequest, RuntimeMode } from '../../../contracts/api';
import type { PreparedClip } from '../player/reading/controller';
import { ApiRequestError, csrfHeaders, sessionReviewError } from './client';
import { validateAudioBlob } from '../player/reading/audio';
export interface NarrationExpectation { provider: string; model: string; format: string }
function unavailable() { return new ApiRequestError(503, { code: 'NARRATION_UNAVAILABLE', message: 'Matching approved audio is unavailable. Your story is ready to read.', retryable: false, operationId: '' }); }
/** Prepared application boundary; production paid narration stays server-controlled. */
export async function requestNarration(request: NarrationRequest, mode: RuntimeMode, operationId: string, expected: NarrationExpectation, signal?: AbortSignal): Promise<PreparedClip> {
  if (!(mode === 'sarvam' ? expected.provider === 'sarvam' : ['mock', 'local'].includes(mode) && expected.provider === 'fixture')) throw unavailable();
  const script = (request.emotion ? `<${request.emotion}>` : '') + request.text + (request.soundAfter ? ` [${request.soundAfter}]` : '');
  if (request.rulesVersion !== 1 || !Number.isInteger(request.partIndex) || !Number.isInteger(request.partCount) || request.partIndex < 0 || request.partIndex >= request.partCount || request.partCount > 8 || !request.text.trim() || /[<>]|\[[A-Za-z_]+\]/u.test(request.text) || script.length > 500 || [...script].length > 500 || !isLanguage(request.language) || !['plain', 'directed'].includes(request.delivery) || (request.emotion !== null && !['happy', 'sad', 'angry', 'fear', 'confused', 'lust', 'whisper', 'shout'].includes(request.emotion)) || (request.soundAfter !== null && !['LAUGH', 'CRY', 'SIGH', 'COUGH'].includes(request.soundAfter)) || (request.delivery === 'plain' && (request.emotion !== null || request.soundAfter !== null))) throw unavailable();
  const controller = new AbortController(); let timedOut = false;
  const abort = () => controller.abort(); if (signal?.aborted) controller.abort(); else signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 115_000);
  try {
    const response = await fetch('/api/v1/narrations', { method: 'POST', headers: { Accept: 'audio/mpeg, audio/wav', 'Content-Type': 'application/json', 'X-Expected-Mode': mode, 'Idempotency-Key': operationId, ...csrfHeaders() }, body: JSON.stringify(request), credentials: 'same-origin', cache: 'no-store', signal: controller.signal });
    if (response.status === 401 || response.status === 403) throw sessionReviewError(response.status, operationId);
    if (!response.ok || response.headers.get('X-Provider') !== expected.provider || response.headers.get('X-Model') !== expected.model || response.headers.get('X-Operation-Id') !== operationId) throw unavailable();
    const max = 5 * 1024 * 1024; if (Number(response.headers.get('Content-Length') ?? 0) > max) throw unavailable();
    const reader = response.body?.getReader(); if (!reader) throw unavailable();
    const chunks: Uint8Array<ArrayBuffer>[] = []; let length = 0;
    while (true) { const value = await reader.read(); if (value.done) break; length += value.value.byteLength; if (length > max) { await reader.cancel(); throw unavailable(); } chunks.push(new Uint8Array(value.value)); }
    const blob = new Blob(chunks, { type: response.headers.get('Content-Type')?.split(';')[0] ?? '' });
    await validateAudioBlob(blob, expected.format);
    const warning = response.headers.get('X-TTS-Warning');
    return { blob, ...expected, ...(warning === 'adjusted-direction' || warning === 'incomplete-quality-checks' ? { warning } : {}) };
  } catch (error) {
    if (timedOut) throw new ApiRequestError(504, { code: 'NARRATION_TIMEOUT', message: 'The audio did not finish. Your story is still here.', retryable: false, operationId });
    throw error;
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
