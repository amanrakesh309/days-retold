import { Link, useLocation } from 'react-router-dom';
import { Icon } from './Icon';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { writingPath } from '../app/writing-path';

export function Navigation({ publicPage = false }: { publicPage?: boolean }) {
  const { path, diary } = useWorkspace(); const { t } = useInterfaceLanguage();
  const { pathname } = useLocation();
  if (publicPage) return <nav className="page-navigation public-navigation" aria-label={t('About Days Retold')}><a href="#how-it-works">{t('How it works')}</a><Link to="/sample">{t('Try a sample')}</Link></nav>;
  const links = [{ route: '/home', label: 'Home', icon: 'home' as const }, { route: '/today', label: 'Today', icon: 'pen' as const }, { route: '/files', label: 'All files', icon: 'files' as const }, { route: '/diary', label: 'Diary', icon: 'diary' as const }, { route: '/book', label: 'My Book', icon: 'book' as const }];
  return <nav className="page-navigation product-navigation" aria-label={t('Your diary')}>
    {links.map(item => <Link key={item.route} className={pathname === item.route ? 'active' : undefined} aria-current={pathname === item.route ? 'page' : undefined} to={item.route === '/today' ? writingPath(path(item.route), Boolean(diary?.setupComplete)) : path(item.route)}><Icon name={item.icon}/><span>{t(item.label)}</span></Link>)}
    <Link className="beta-feedback-link" to="/feedback"><Icon name="feedback"/><span>{t('Share feedback')}</span><small className="beta-feedback-badge">{t('Beta')}</small></Link>
  </nav>;
}
