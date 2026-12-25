import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Capabilities } from '../../../contracts/api';
import { getCapabilities } from '../api/client';
import { changeOperatorSession } from '../api/session';
import './operator.css';

export function OperatorAccess() {
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController(); pending.current = controller;
    getCapabilities(controller.signal).then(value => { if (!controller.signal.aborted) setCapabilities(value); })
      .catch(() => { if (!controller.signal.aborted) setError('Operator access is unavailable. Refresh the page to check again. Your writing stays available.'); })
      .finally(() => { if (!controller.signal.aborted) { setLoading(false); pending.current = null; } });
    return () => { controller.abort(); pending.current?.abort(); };
  }, []);

  async function changeSession(action: 'login' | 'logout') {
    if (pending.current || busy) return;
    const controller = new AbortController(); pending.current = controller; setBusy(true); setError('');
    const credentials = action === 'login' ? { username, password } : undefined;
    setPassword('');
    try {
      const result = await changeOperatorSession(action, credentials, controller.signal);
      if (controller.signal.aborted) return;
      setCapabilities(result.capabilities); setError(result.error ?? '');
    } catch {
      if (!controller.signal.aborted) { setCapabilities(null); setError('Operator access could not be refreshed. Refresh the page and review before trying again. Your writing stays available.'); }
    } finally { if (!controller.signal.aborted) { pending.current = null; setBusy(false); } }
  }

  const access = capabilities?.access;
  return <section className="page-content operator-access">
    <p className="eyebrow">DAYS RETOLD</p><h1>Operator access</h1>
    <p>This session controls processing access. Your diary stays in this browser, with the same saved entries after sign-out.</p>
    {loading ? <p role="status">Checking access…</p> : access?.authenticated ? <>
      <p role="status">Signed in as the operator. Processing availability still follows the service controls.</p>
      <button className="quiet-button" disabled={busy} onClick={() => void changeSession('logout')}>{busy ? 'Signing out…' : 'Sign out'}</button>
    </> : access?.operatorLoginAvailable ? <form onSubmit={event => { event.preventDefault(); void changeSession('login'); }}>
      <label className="field-label" htmlFor="operator-name">Operator name</label>
      <input id="operator-name" name="username" autoComplete="username" required value={username} disabled={busy} onChange={event => setUsername(event.target.value)}/>
      <label className="field-label" htmlFor="operator-password">Password</label>
      <input id="operator-password" name="password" type="password" autoComplete="current-password" required value={password} disabled={busy} onChange={event => setPassword(event.target.value)}/>
      <button className="button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form> : <p>Operator sign-in is unavailable here. You can keep writing locally or open the fictional sample.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <p className="operator-review-note">Signing in or out never sends a waiting entry, recording or story. Return to the action and review it before choosing to send.</p>
    <div className="operator-links"><Link to="/today">Return to writing</Link><Link to="/sample">Try the fictional sample</Link></div>
  </section>;
}
