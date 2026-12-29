import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Capabilities } from '../../../contracts/api';
import { getCapabilities } from '../api/client';
import { changeOperatorSession, notifyOperatorAccess } from '../api/session';
import { useWorkspace } from '../app/WorkspaceContext';
import './operator.css';

export function OperatorAccess() {
  const { t } = useInterfaceLanguage();
  const { path } = useWorkspace();
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController(); pending.current = controller;
    getCapabilities(controller.signal).then(value => { if (!controller.signal.aborted) { setCapabilities(value); notifyOperatorAccess(value.access); } })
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
    <p className="eyebrow">{t("DAYS RETOLD")}</p><h1>{t("Operator access")}</h1>
    <p>{t("This session controls processing access. Your diary stays in this browser, with the same saved entries after sign-out.")}</p>
    {loading ? <p role="status">{t("Checking access…")}</p> : access?.authenticated ? <>
      <p role="status">{t("Signed in as the operator. Processing availability still follows the service controls.")}</p>
      <button className="quiet-button" disabled={busy} onClick={() => void changeSession('logout')}>{busy ? t("Signing out…") : t("Sign out")}</button>
    </> : access?.operatorLoginAvailable ? <form onSubmit={event => { event.preventDefault(); void changeSession('login'); }}>
      <label className="field-label" htmlFor="operator-name">{t("Operator name")}</label>
      <input id="operator-name" name="username" autoComplete="username" required value={username} disabled={busy} onChange={event => setUsername(event.target.value)}/>
      <label className="field-label" htmlFor="operator-password">{t("Password")}</label>
      <input id="operator-password" name="password" type="password" autoComplete="current-password" required value={password} disabled={busy} onChange={event => setPassword(event.target.value)}/>
      <button className="button" type="submit" disabled={busy}>{busy ? t("Signing in…") : t("Sign in")}</button>
    </form> : <p>{t("Operator sign-in is unavailable here. You can keep writing locally or open the fictional sample.")}</p>}
    {error && <p className="form-error" role="alert">{t(error)}</p>}
    <p className="operator-review-note">{t("Signing in or out never sends a waiting entry, recording or story. Return to the action and review it before choosing to send.")}</p>
    <div className="operator-links"><Link to={path('/today')}>{t("Return to writing")}</Link><Link to="/sample">{t("Try the fictional sample")}</Link></div>
  </section>;
}
