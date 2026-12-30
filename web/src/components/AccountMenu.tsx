import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Capabilities } from '../../../contracts/api';
import { getCapabilities } from '../api/client';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { Icon } from './Icon';
import { useOptionalWriter } from '../accounts/WriterContext';

export function AccountMenu() {
  const { profile, path } = useWorkspace(); const { pathname } = useLocation(); const { t } = useInterfaceLanguage();
  const [access, setAccess] = useState<Capabilities['access']>();
  const writer = useOptionalWriter();
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => {
    if (profile !== 'sarvam') { setAccess(undefined); return; }
    const controller = new AbortController();
    const refresh = () => { void getCapabilities(controller.signal).then(value => { if (!controller.signal.aborted) setAccess(value.access); }).catch(() => { if (!controller.signal.aborted) setAccess(undefined); }); };
    const changed = (event: Event) => { if (!controller.signal.aborted) setAccess((event as CustomEvent<Capabilities['access']>).detail); };
    if (pathname !== '/operator') refresh();
    window.addEventListener('days-retold:access-change', changed);
    return () => { controller.abort(); window.removeEventListener('days-retold:access-change', changed); };
  }, [profile, pathname]);
  const account = writer?.session?.account;
  const label = account?.displayName ?? (access?.authenticated ? access.displayName || t('Signed in') : t('Local diary'));
  async function signOut() {
    if (!writer || busy) return;
    setBusy(true); setError('');
    try { await writer.signOut(); } catch (failure) { setError(failure instanceof Error ? failure.message : 'Sign-out is unavailable. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="account-controls" role="group" aria-label={t('Account')}>
    <details className="account-menu"><summary role="button" aria-label={t('Account')}><Icon name="user"/><span className="account-name">{label}</span><span className="account-chevron" aria-hidden="true">⌄</span></summary><div className="account-popover">
      <p className="account-status">{account ? 'Writer account' : access?.authenticated ? t('Signed in') : t('Local diary')}</p>{account ? <p className="account-display-name">{account.displayName}</p> : access?.authenticated && access.displayName && <p className="account-display-name">{access.displayName}</p>}
      <Link to={path('/settings')} aria-label={t('Account settings')}>{t('Settings')}</Link>
      <Link to="/feedback">{t('Share feedback')}</Link>
      {writer && !account && <Link to="/login">Sign in</Link>}
      {access?.authenticated && <Link to={path('/operator')}>{t('Manage processing access')}</Link>}
      {account && <button className="quiet-button" onClick={() => void signOut()} disabled={busy}>{busy ? 'Signing out…' : 'Sign out of account'}</button>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div></details>
    <Link className="settings-link" to={path('/settings')} aria-label={t('Settings')} title={t('Settings')} aria-current={pathname === '/settings' ? 'page' : undefined}><Icon name="settings"/></Link>
  </div>;
}
