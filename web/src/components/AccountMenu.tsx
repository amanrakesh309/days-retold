import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Capabilities } from '../../../contracts/api';
import { getCapabilities } from '../api/client';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { Icon } from './Icon';

export function AccountMenu() {
  const { profile, path } = useWorkspace(); const { pathname } = useLocation(); const { t } = useInterfaceLanguage();
  const [access, setAccess] = useState<Capabilities['access']>();
  useEffect(() => {
    if (profile !== 'sarvam') { setAccess(undefined); return; }
    const controller = new AbortController();
    const refresh = () => { void getCapabilities(controller.signal).then(value => { if (!controller.signal.aborted) setAccess(value.access); }).catch(() => { if (!controller.signal.aborted) setAccess(undefined); }); };
    const changed = (event: Event) => { if (!controller.signal.aborted) setAccess((event as CustomEvent<Capabilities['access']>).detail); };
    if (pathname !== '/operator') refresh();
    window.addEventListener('days-retold:access-change', changed);
    return () => { controller.abort(); window.removeEventListener('days-retold:access-change', changed); };
  }, [profile, pathname]);
  const label = access?.authenticated ? access.displayName || t('Signed in') : t('Local diary');
  return <div className="account-controls" role="group" aria-label={t('Account')}>
    <details className="account-menu"><summary role="button" aria-label={t('Account')}><Icon name="user"/><span className="account-name">{label}</span><span className="account-chevron" aria-hidden="true">⌄</span></summary><div className="account-popover">
      <p className="account-status">{access?.authenticated ? t('Signed in') : t('Local diary')}</p>{access?.authenticated && access.displayName && <p className="account-display-name">{access.displayName}</p>}
      <Link to={path('/settings')} aria-label={t('Account settings')}>{t('Settings')}</Link>
      <Link to={path('/operator')}>{t(access?.authenticated ? 'Manage access' : 'Sign in')}</Link>
    </div></details>
    <Link className="settings-link" to={path('/settings')} aria-label={t('Settings')} title={t('Settings')} aria-current={pathname === '/settings' ? 'page' : undefined}><Icon name="settings"/></Link>
  </div>;
}
