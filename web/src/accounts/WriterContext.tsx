import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { DraftSession } from '../app/draft-session';

export interface WriterAccount { id: string; username: string | null; displayName: string; provider: 'password' | 'google' }
interface WriterSession { schemaVersion: 1; authenticated: boolean; account: WriterAccount | null; registrationAvailable: boolean; googleAvailable: boolean; csrfToken: string }
export interface WorkspaceMemory { sessions: Map<string, DraftSession>; buffers: Record<string, string> }
interface WriterState {
  session: WriterSession | null;
  status: 'loading' | 'ready' | 'unavailable';
  refresh(): Promise<WriterSession>;
  authenticate(action: 'login' | 'register', fields: Record<string, string>): Promise<void>;
  signOut(): Promise<void>;
  memory(owner: string): WorkspaceMemory;
}
const WriterContext = createContext<WriterState | null>(null);
const CHANNEL = 'days-retold:writer-session';

async function readSession(signal?: AbortSignal): Promise<WriterSession> {
  const response = await fetch('/auth/session', { credentials: 'same-origin', cache: 'no-store', signal });
  if (!response.ok) throw new Error('Sign-in is unavailable. Please try again.');
  const value = await response.json() as WriterSession;
  if (value.schemaVersion !== 1 || typeof value.csrfToken !== 'string' || typeof value.authenticated !== 'boolean'
      || typeof value.registrationAvailable !== 'boolean' || typeof value.googleAvailable !== 'boolean'
      || value.authenticated && (!value.account || !/^[0-9a-f-]{36}$/u.test(value.account.id)
        || typeof value.account.displayName !== 'string' || !['password', 'google'].includes(value.account.provider)))
    throw new Error('Sign-in is unavailable. Please try again.');
  return { ...value, account: value.authenticated ? value.account : null };
}

function failure(status: number, code?: string) {
  if (code === 'SIGN_IN_FAILED') return 'The username or password is incorrect.';
  if (code === 'ACCOUNT_UNAVAILABLE') return 'That username is unavailable. Please choose another.';
  if (code === 'INVALID_ACCOUNT') return 'Check your username and password. Passwords need 15–128 characters and must match.';
  if (status === 429) return 'Too many attempts. Wait a minute before trying again.';
  if (status === 403) return 'Your sign-in page expired. Please try again.';
  return 'Sign-in is unavailable. Please try again.';
}

export function WriterProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<WriterSession | null>(null);
  const [status, setStatus] = useState<WriterState['status']>('loading');
  const memories = useRef(new Map<string, WorkspaceMemory>());
  const sequence = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const mounted = useRef(true);
  async function refresh() {
    const current = ++sequence.current;
    try {
      const next = await readSession();
      if (mounted.current && current === sequence.current) { setSession(next); setStatus('ready'); }
      return next;
    } catch (error) {
      if (mounted.current && current === sequence.current) { setSession(null); setStatus('unavailable'); }
      throw error;
    }
  }
  useEffect(() => {
    mounted.current = true;
    void refresh().catch(() => {});
    const check = () => { if (document.visibilityState !== 'hidden') void refresh().catch(() => {}); };
    const protect = (event: BeforeUnloadEvent) => {
      if ([...memories.current.values()].some(memory => Object.values(memory.buffers).some(Boolean)
        || [...memory.sessions.values()].some(draft => draft.needsProtection))) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('beforeunload', protect);
    const timer = window.setInterval(check, 60_000);
    if (typeof BroadcastChannel !== 'undefined') { channel.current = new BroadcastChannel(CHANNEL); channel.current.onmessage = check; }
    return () => {
      mounted.current = false; ++sequence.current; window.clearInterval(timer); channel.current?.close(); channel.current = null;
      window.removeEventListener('focus', check); document.removeEventListener('visibilitychange', check); window.removeEventListener('beforeunload', protect);
    };
  }, []);
  async function mutate(action: 'login' | 'register' | 'logout', fields: Record<string, string>) {
    const current = await refresh();
    const response = await fetch(`/auth/${action}`, { method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-CSRF-TOKEN': current.csrfToken }, body: new URLSearchParams(fields) });
    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { code?: string };
      await refresh().catch(() => {});
      throw new Error(failure(response.status, error.code));
    }
    const next = await refresh();
    channel.current?.postMessage('changed');
    if (action !== 'logout' && !next.authenticated) throw new Error('Sign-in could not be confirmed. Please try again.');
  }
  return <WriterContext.Provider value={{ session, status, refresh,
    authenticate: (action, fields) => mutate(action, fields),
    async signOut() {
      const memory = session?.account ? memories.current.get(session.account.id) : undefined;
      const saved = memory ? await Promise.all([...memory.sessions.values()].map(draft => draft.flushDraft())) : [];
      if (saved.some(value => !value) || memory && Object.values(memory.buffers).some(Boolean))
        throw new Error('Some words are not saved. Return to your entry and copy them before signing out.');
      await mutate('logout', {});
    },
    memory(owner) {
      if (!memories.current.has(owner)) memories.current.set(owner, { sessions: new Map(), buffers: {} });
      return memories.current.get(owner)!;
    },
  }}>{children}</WriterContext.Provider>;
}

export function useWriter() { const value = useContext(WriterContext); if (!value) throw new Error('Writer provider is required.'); return value; }
export function useOptionalWriter() { return useContext(WriterContext); }
