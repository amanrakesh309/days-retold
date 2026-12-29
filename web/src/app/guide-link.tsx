import { useInterfaceLanguage } from './InterfaceLanguage';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useWorkspace } from './WorkspaceContext';

export type GuideSection = 'writing' | 'recording' | 'stories' | 'book' | 'privacy' | 'processing-details';

export function guidePath(settingsPath: string, section?: GuideSection): string {
  const [pathname, query = ''] = settingsPath.split('?');
  const parameters = new URLSearchParams(query);
  parameters.set('tab', 'guide');
  return `${pathname}?${parameters}${section ? `#${section}` : ''}`;
}

/** Help opens separately so a reviewed excerpt or playing story keeps its place. */
export function GuideLink({ section, children }: { section: GuideSection; children: ReactNode }) {
  const { t } = useInterfaceLanguage();
  const { path } = useWorkspace();
  return <Link className="guide-link" to={guidePath(path('/settings'), section)} target="_blank" rel="noopener">
    {children}<span aria-hidden="true"> ↗</span><span className="sr-only">{t(" (opens in a new tab)")}</span>
  </Link>;
}
