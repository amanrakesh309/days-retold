import { useEffect, useRef } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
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

export function App({ repository, initialProfile }: { repository?: DiaryRepository; initialProfile?: ServerProfile } = {}) {
  return <WorkspaceProvider repository={repository} initialProfile={initialProfile}><InterfaceLanguageProvider><DiaryShell/></InterfaceLanguageProvider></WorkspaceProvider>;
}

function DiaryShell() {
  const { pathname, search, state } = useLocation();
  const { diary, loading, connectionNotice, path } = useWorkspace();
  const { t } = useInterfaceLanguage();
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
  return <>
    <ActionHints/>
    <a className="skip-link" href="#main">{t("Skip to page")}</a>
    <div className={`journal${publicPage ? ' journal--public' : ' journal--product'}${sample || storyReader || bookReader ? ' journal--reader' : ''}${sample ? ' journal--sample' : ''}`}>
      <header className="masthead">
        <Link className="brand" to="/" aria-label={t('Days Retold home')}><BrandMark/><span className="brand-type"><span translate="no">{t("Days Retold")}</span><span className="brand-tagline">{t('Your days, another way.')}</span></span></Link>

      </header>
      <Navigation publicPage={publicPage}/>
      <div className="masthead-settings"><InterfaceSelector/>{publicPage ? <Link className="public-signin text-link" to={path('/operator')}>{t('Sign in')}</Link> : <AccountMenu/>}</div>
      <WorkspaceControls placement="banner"/>
      <main id="main" ref={content} tabIndex={-1}>
        <RecoveredWordsNotice/>
        {connectionNotice && <p className="connection-note">{t("Service details are unavailable. Your diary stays local; no processing will be sent.")}</p>}
        {loading ? <div className="page-content opening-page"><p role="status">{t("Opening your diary…")}</p></div> : <Routes>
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
        </Routes>}
      </main>
      <WorkspaceControls/>
    </div>
  </>;
}
