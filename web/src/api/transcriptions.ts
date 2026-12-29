import { isSpeechLanguage } from '../../../contracts/languages';
import type { SpeechLanguage } from '../../../contracts/api';
import type { RuntimeMode, TranscriptionResponse } from '../../../contracts/api';
import { ApiRequestError, csrfHeaders, sessionReviewError } from './client';
export type TranscriptionMode = 'transcribe' | 'codemix';
export interface TranscriptionResult extends TranscriptionResponse { provider: string; model: string; operationId: string }
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
function invalid(): ApiRequestError { return new ApiRequestError(502, { code: 'INVALID_RESPONSE', message: 'The transcript could not be read. Your typed words are still here.', retryable: false, operationId: '' }); }
function transcript(value: unknown): value is TranscriptionResponse {
  if (!object(value) || Object.keys(value).length !== 2 || !Object.hasOwn(value, 'transcript') || !Object.hasOwn(value, 'detectedLanguage')) return false;
  return typeof value.transcript === 'string' && Boolean(value.transcript.trim()) && Array.from(value.transcript).length <= 8000
    && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value.transcript)
    && (value.detectedLanguage === null || isSpeechLanguage(value.detectedLanguage));
}
/** Called only after explicit consent; the caller cannot select a provider or destination. */
export async function transcribeRecording(wav: Blob, mode: TranscriptionMode, runtime: RuntimeMode, operationId: string, signal?: AbortSignal, languageCode: SpeechLanguage | 'unknown' = 'unknown'): Promise<TranscriptionResult> {
  if (!['mock', 'local', 'sarvam'].includes(runtime) || !['transcribe', 'codemix'].includes(mode) || languageCode !== 'unknown' && !isSpeechLanguage(languageCode) || wav.type !== 'audio/wav' || wav.size < 46 || wav.size > 960044) {
    throw new ApiRequestError(422, { code: 'INVALID_TRANSCRIPTION_REQUEST', message: 'This recording is unavailable. You can record again or keep typing.', retryable: false, operationId });
  }
  const controller = new AbortController(); let timedOut = false;
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort(); else signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 20000);
  try {
    const response = await fetch(`/api/v1/transcriptions?mode=${mode}${languageCode === 'unknown' ? '' : '&language=' + encodeURIComponent(languageCode)}`, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'audio/wav', 'X-Expected-Mode': runtime, 'Idempotency-Key': operationId, ...csrfHeaders() }, body: wav, cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
    if (response.status === 401 || response.status === 403) throw sessionReviewError(response.status, operationId);
    const value: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const safe = object(value) && typeof value.code === 'string' && typeof value.message === 'string' && typeof value.retryable === 'boolean' && typeof value.operationId === 'string';
      throw new ApiRequestError(response.status, safe ? value as unknown as { code: string; message: string; retryable: boolean; operationId: string } : { code: 'TRANSCRIPTION_UNAVAILABLE', message: 'The transcript is unavailable. Your typed words are still here.', retryable: true, operationId });
    }
    const provider = runtime === 'sarvam' ? 'sarvam' : 'fixture'; const model = runtime === 'sarvam' ? 'saaras:v4' : 'fixture-v1';
    if (!transcript(value) || response.headers.get('X-Provider') !== provider || response.headers.get('X-Model') !== model || response.headers.get('X-Operation-Id') !== operationId) throw invalid();
    return { ...value, provider, model, operationId };
  } catch (error) {
    if (timedOut) throw new ApiRequestError(504, { code: 'TRANSCRIPTION_TIMEOUT', message: 'Transcription took too long. Your typed words are still here. Retry only when you choose.', retryable: true, operationId });
    throw error;
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
