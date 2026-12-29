import type { Capabilities } from '../../../contracts/api';
import { ApiRequestError, csrfHeaders, getCapabilities, sessionReviewError } from './client';

export interface OperatorCredentials { username: string; password: string }
export interface OperatorSessionResult { capabilities: Capabilities; error: string | null }

/** An explicit operator action only. It has no reference to diary input or pending work. */
export async function changeOperatorSession(action: 'login' | 'logout', credentials?: OperatorCredentials, signal?: AbortSignal): Promise<OperatorSessionResult> {
  let error: string | null = null;
  try {
    const token = csrfHeaders();
    if (!token['X-CSRF-TOKEN']) throw sessionReviewError(403);
    const body = action === 'login' ? new URLSearchParams({ username: credentials?.username ?? '', password: credentials?.password ?? '' }).toString() : '';
    const response = await fetch(`/session/${action}`, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', ...token }, body, credentials: 'same-origin', cache: 'no-store', signal });
    if (response.status === 401 || response.status === 403) throw sessionReviewError(response.status);
    const value: unknown = await response.json().catch(() => null);
    if (!response.ok || typeof value !== 'object' || value === null || !('authenticated' in value) || value.authenticated !== (action === 'login')) {
      throw new ApiRequestError(response.status || 502, { code: 'SESSION_UNAVAILABLE', message: 'Operator access could not be confirmed. Refresh the page and review before trying again. Your writing stays available.', retryable: false, operationId: '' });
    }
  } catch (caught) {
    if (signal?.aborted) throw caught;
    error = caught instanceof ApiRequestError ? caught.message : 'Operator access is unavailable. Refresh the page and review before trying again. Your writing stays available.';
  }
  // Login and logout rotate session tokens. Refresh even when the action was rejected;
  // never use this response to retry or submit another operation.
  const capabilities = await getCapabilities(signal);
  notifyOperatorAccess(capabilities.access);
  return { capabilities, error };
}

/** Share access labels in memory; no credentials, tokens or diary material. */
export function notifyOperatorAccess(access: Capabilities['access']) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('days-retold:access-change', { detail: access }));
}
