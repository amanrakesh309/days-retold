import { useEffect, useRef } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Icon } from './components/Icon';
import { Navigation } from './components/Navigation';
import { Welcome } from './diary/Welcome';
import { Diary } from './diary/Diary';
import { Book } from './book/Book';
import { SampleReader } from './book/SampleReader';
import { Today } from './diary/Today';
import { OperatorAccess } from './access/OperatorAccess';
import { WorkspaceProvider, useWorkspace } from './app/WorkspaceContext';
import { WorkspaceControls } from './app/WorkspaceControls';
import { RecoveredWordsNotice } from './app/RecoveredWordsNotice';
import type { DiaryRepository } from './storage';
import type { ServerProfile } from '../../contracts/api';

export function App({ repository, initialProfile }: { repository?: DiaryRepository; initialProfile?: ServerProfile } = {}) {
  return <WorkspaceProvider repository={repository} initialProfile={initialProfile}><DiaryShell/></WorkspaceProvider>;
}

function DiaryShell() {
  const { pathname, search, state } = useLocation();
  const { diary, loading, connectionNotice, volatileText } = useWorkspace();
  const content = useRef<HTMLElement>(null);
  const currentPath = pathname + search;
  const previousPath = useRef(currentPath);
  useEffect(() => {
    if (previousPath.current !== currentPath) {
      const returnTarget = state?.returnFocus ? document.getElementById(state.returnFocus) : null;
      (returnTarget ?? content.current)?.focus();
      window.scrollTo(0, 0);
      previousPath.current = currentPath;
    }
  }, [currentPath, state]);
  const sample = pathname === '/sample';
  const storyReader = pathname === '/diary' && new URLSearchParams(search).get('view') === 'story' && new URLSearchParams(search).get('style') !== 'comedy';
  const bookReader=pathname==='/book' && new URLSearchParams(search).has('chapter');
  return <>
    <a className="skip-link" href="#main">Skip to page</a>
    <div className={`journal ${sample || storyReader || bookReader ? 'journal--reader' : ''}`}>
      {!sample && !storyReader && !bookReader && <header className="masthead">
        <Link className="brand" to="/" aria-label="Days Retold home"><Icon name="book"/><span>Days Retold</span></Link>
        <span className="edition">A LITTLE WONDER, EVERY DAY</span>
      </header>}
      <WorkspaceControls banner/>
      <main id="main" ref={content} tabIndex={-1}>
        <RecoveredWordsNotice/>
        {connectionNotice && <p className="connection-note">Service details are unavailable. Your diary stays local; no processing will be sent.</p>}
        {loading ? <div className="page-content opening-page"><p role="status">Opening your diary…</p></div> : <Routes>
          <Route path="/" element={diary?.setupComplete || volatileText ? <Navigate to="/today" replace/> : <Welcome/>}/>
          <Route path="/today" element={<Today/>}/>
          <Route path="/diary" element={<Diary/>}/>
          <Route path="/book" element={<Book/>}/>
          <Route path="/sample" element={<SampleReader/>}/>
          <Route path="/operator" element={<OperatorAccess/>}/>
          <Route path="*" element={<div className="page-content empty-page"><p className="eyebrow">A PAGE OUT OF PLACE</p><h1>This page wandered off.</h1><Link className="button" to="/">Return to the diary</Link></div>}/>
        </Routes>}
      </main>
      <WorkspaceControls/>
      {!sample && <Navigation/>}
    </div>
    <footer className="site-footer">Your days, another way.</footer>
  </>;
}
