import { useEffect, useRef } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BrandMark } from './components/BrandMark';
import { Navigation } from './components/Navigation';
import { Welcome } from './diary/Welcome';
import { Diary } from './diary/Diary';
import { Book } from './book/Book';
import { SampleReader } from './book/SampleReader';
import { Today } from './diary/Today';
import { OperatorAccess } from './access/OperatorAccess';
import { WorkspaceProvider, useWorkspace } from './app/WorkspaceContext';
import { WorkspaceControls } from './app/WorkspaceControls';
import { Settings } from './app/Settings';
import { RecoveredWordsNotice } from './app/RecoveredWordsNotice';
import type { DiaryRepository } from './storage';
import type { ServerProfile } from '../../contracts/api';
import { InterfaceLanguageProvider, useInterfaceLanguage } from './app/InterfaceLanguage';
import { InterfaceSelector } from './components/InterfaceSelector';
import { AccountMenu } from './components/AccountMenu';
import { Home } from './home/Home';
import { Files } from './files/Files';
import { ActionHints } from './components/ActionHints';
import { WriterProvider, useWriter, useOptionalWriter, type WorkspaceMemory } from './accounts/WriterContext';
import { AuthPage, safeReturn } from './accounts/AuthPage';
import { PreviewDiaryGate } from './accounts/PreviewDiaryGate';
import { PrivacyPage } from './accounts/PrivacyPage';
import { FeedbackPage } from './feedback/FeedbackPage';

export function App({ repository, initialProfile }: { repository?: DiaryRepository; initialProfile?: ServerProfile } = {}) {
  return <WriterProvider><WriterGate repository={repository} initialProfile={initialProfile}/></WriterProvider>;
}

function WriterGate(props: { repository?: DiaryRepository; initialProfile?: ServerProfile }) {
  const { session, status, memory } = useWriter();
  const { pathname, search } = useLocation();
  const sample = pathname === '/sample' || new URLSearchParams(search).get('workspace') === 'sample';
  const personal = ['/home', '/files', '/today', '/diary', '/book', '/settings'].includes(pathname) && !sample;
  const account = session?.account;
  if (pathname === '/privacy') return <PrivacyPage/>;
  if (pathname === '/feedback') return <FeedbackPage/>;
  if (pathname === '/login' || pathname === '/register') {
    if (status === 'ready' && account) return <Navigate to={safeReturn(new URLSearchParams(search).get('returnTo'))} replace/>;
    return <AuthPage key={pathname} registration={pathname === '/register'}/>;
  }
  if (personal && status === 'loading') return <div className="auth-paper auth-content"><p role="status">Checking sign-in…</p></div>;
  if (personal && !account) return <Navigate to={`/login?returnTo=${encodeURIComponent(pathname + search)}`} replace/>;
  const owner = sample ? 'sample' : account?.id ?? 'public';
  return <DiaryApp key={owner} {...props} ownerId={account?.id} enabled={sample || Boolean(account)} memory={memory(owner)}/>;
}

/** Diary composition; the application root confirms identity before enabling personal storage. */
export function DiaryApp({ repository, initialProfile, ownerId, enabled = true, memory }: {
  repository?: DiaryRepository; initialProfile?: ServerProfile; ownerId?: string; enabled?: boolean; memory?: WorkspaceMemory;
} = {}) {
  return <WorkspaceProvider repository={repository} initialProfile={initialProfile} ownerId={ownerId} enabled={enabled} memory={memory}><InterfaceLanguageProvider><DiaryShell/></InterfaceLanguageProvider></WorkspaceProvider>;
}

function DiaryShell() {
  const { pathname, search, state } = useLocation();
  const { diary, loading, connectionNotice, path } = useWorkspace();
  const { t } = useInterfaceLanguage();
  const writer = useOptionalWriter();
  const publicPage = pathname === '/';
  const content = useRef<HTMLElement>(null);
  const currentPath = pathname + search;
  const previousPath = useRef(currentPath);
  useEffect(() => {
    if (previousPath.current !== currentPath) {
      const returnTarget = state?.returnFocus ? document.getElementById(state.returnFocus) : null;
      if (returnTarget) returnTarget.focus({ preventScroll: true });
      else { content.current?.focus(); window.scrollTo(0, 0); }
      previousPath.current = currentPath;
    }
  }, [currentPath, state]);
  const sample = pathname === '/sample';
  const storyReader = pathname === '/diary' && new URLSearchParams(search).get('view') === 'story' && new URLSearchParams(search).get('style') !== 'comedy';
  const bookReader=pathname==='/book' && new URLSearchParams(search).has('chapter');
  const pageArt: Record<string, string> = { '/': 'mist', '/home': 'mist', '/today': 'botanical', '/diary': 'mist', '/files': 'shore', '/book': 'mist', '/settings': 'botanical' };
  return <>
    <ActionHints/>
    <a className="skip-link" href="#main">{t("Skip to page")}</a>
    <div className={`journal${publicPage ? ' journal--public' : ' journal--product'}${sample || storyReader || bookReader ? ' journal--reader' : ''}${sample ? ' journal--sample' : ''}`}>
      <header className="masthead">
        <Link className="brand" to="/" aria-label={t('Days Retold home')}><BrandMark/><span className="brand-type"><span translate="no">{t("Days Retold")}</span><span className="brand-tagline">{t('Your days, another way.')}</span></span></Link>

      </header>
      <Navigation publicPage={publicPage}/>
      <div className="masthead-settings"><InterfaceSelector/>{publicPage && !writer?.session?.account ? <Link className="public-signin text-link" to="/login">{t('Sign in')}</Link> : <AccountMenu/>}</div>
      <WorkspaceControls placement="banner"/>
      <main id="main" ref={content} tabIndex={-1} data-page-art={sample || storyReader || bookReader ? undefined : pageArt[pathname]}>
        <RecoveredWordsNotice/>
        {connectionNotice && <p className="connection-note">{t("Service details are unavailable. Your diary stays local; no processing will be sent.")}</p>}
        {loading ? <div className="page-content opening-page"><p role="status">{t("Opening your diary…")}</p></div> : <PreviewDiaryGate enabled={!publicPage && pathname !== '/operator'}><Routes>
          <Route path="/" element={<Welcome/>}/>
          <Route path="/home" element={<Home/>}/>
          <Route path="/files" element={<Files key={diary?.diaryId ?? 'unavailable'}/>}/>
          <Route path="/today" element={<Today/>}/>
          <Route path="/diary" element={<Diary/>}/>
          <Route path="/book" element={<Book/>}/>
          <Route path="/sample" element={<SampleReader/>}/>
          <Route path="/settings" element={<Settings/>}/>
          <Route path="/operator" element={<OperatorAccess/>}/>
          <Route path="*" element={<div className="page-content empty-page"><p className="eyebrow">{t("A PAGE OUT OF PLACE")}</p><h1>{t("This page wandered off.")}</h1><Link className="button" to="/">{t("Return to the diary")}</Link></div>}/>
        </Routes></PreviewDiaryGate>}
      </main>
      <WorkspaceControls/>
    </div>
  </>;
}
