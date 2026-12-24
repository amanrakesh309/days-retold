import { useEffect, useRef } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Icon } from './components/Icon';
import { Navigation } from './components/Navigation';
import { Welcome } from './diary/Welcome';
import { Diary } from './diary/Diary';
import { Book } from './book/Book';
import { SampleReader } from './book/SampleReader';

export function App() {
  const { pathname, state } = useLocation();
  const content = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (previousPath.current !== pathname) {
      const returnTarget = state?.returnFocus === 'sample-opener' ? document.getElementById('sample-opener') : null;
      (returnTarget ?? content.current)?.focus();
      window.scrollTo(0, 0);
      previousPath.current = pathname;
    }
  }, [pathname, state]);
  const sample = pathname === '/sample';
  return <>
    <a className="skip-link" href="#main">Skip to page</a>
    <div className={`journal ${sample ? 'journal--reader' : ''}`}>
      {!sample && <header className="masthead">
        <Link className="brand" to="/" aria-label="Days Retold home"><Icon name="book"/><span>Days Retold</span></Link>
        <span className="edition">A LITTLE WONDER, EVERY DAY</span>
      </header>}
      <main id="main" ref={content} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Welcome/>}/>
          <Route path="/today" element={<Welcome/>}/>
          <Route path="/diary" element={<Diary/>}/>
          <Route path="/book" element={<Book/>}/>
          <Route path="/sample" element={<SampleReader/>}/>
          <Route path="*" element={<div className="page-content empty-page"><p className="eyebrow">A PAGE OUT OF PLACE</p><h1>This page wandered off.</h1><Link className="button" to="/">Return to the diary</Link></div>}/>
        </Routes>
      </main>
      {!sample && <Navigation/>}
    </div>
    <footer className="site-footer">Your days, another way.</footer>
  </>;
}
