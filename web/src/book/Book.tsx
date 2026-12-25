import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { Link, useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useWorkspace } from '../app/WorkspaceContext';
import type { BookSnapshot } from '../storage';
import { FantasyReader } from './FantasyReader';
import { LastChapterNote } from './LastChapterNote';
import './book.css';

export function Book() {
  const { diary, repository, path } = useWorkspace();
  const { search } = useLocation();
  const [book, setBook] = useState<BookSnapshot | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setBook(null); setError('');
    if (!diary) return;
    const subscription = liveQuery(() => repository.getBookSnapshot(diary.diaryId)).subscribe({ next: setBook,
      error: () => { setBook(null); setError('Your book could not be opened. Your saved chapters have not been changed.'); } });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, repository]);
  const requested = new URLSearchParams(search).get('chapter');
  const chapterNumber = requested && /^[1-9]\d*$/.test(requested) ? Number(requested) : null;
  function chapterPath(number: number) {
    const query = new URLSearchParams(path('/book').split('?')[1]); query.set('chapter', String(number)); return `/book?${query}`;
  }
  if (error) return <section className="page-content book-page"><h1>My Book</h1><p role="alert" className="form-error">{error}</p><Link className="text-link" to={path('/diary')}>Open Diary</Link></section>;
  if (!book || book.diary.diaryId !== diary?.diaryId) return <section className="page-content book-page"><p role="status">Opening your book…</p></section>;
  if (requested) {
    const selected = book.chapters.find(item => item.chapter.number === chapterNumber);
    if (!selected) return <section className="page-content book-page"><h1>This chapter is no longer in your book.</h1><p>Your saved originals remain in Diary.</p><Link className="text-link" to={path('/book')}>Back to my book</Link></section>;
    const index = book.chapters.indexOf(selected); const previous = book.chapters[index - 1]; const next = book.chapters[index + 1];
    return <FantasyReader take={selected.take} chapterNumber={selected.chapter.number} backTo={path('/book')}>
      <nav className="chapter-pagination" aria-label="Chapter navigation">{previous && <Link className="text-link" to={chapterPath(previous.chapter.number)}>← Previous chapter</Link>}{next && <Link className="text-link" to={chapterPath(next.chapter.number)}>Next chapter →</Link>}</nav>
    </FantasyReader>;
  }
  if (book.memory && book.chapters.length) return <section className="page-content book-page">
    <p className="eyebrow">MY BOOK · {book.chapters.length} {book.chapters.length === 1 ? 'CHAPTER' : 'CHAPTERS'}</p>
    <div className="chapter-ornament" aria-hidden="true"><span/><Icon name="leaf"/><span/></div>
    <h1>{book.memory.bookTitle}</h1><p className="book-alias">{book.memory.alias}</p>
    <p className="field-help">Only the fantasy chapters you confirm belong here. Your originals stay in Diary.</p>
    <LastChapterNote/>
    <nav className="book-chapters" aria-label="Chapters"><ol>{book.chapters.map(({ chapter, take }) => <li key={chapter.number}><Link to={chapterPath(chapter.number)}>Chapter {chapter.number} · {take.title}</Link></li>)}</ol></nav>
    <details className="book-memory"><summary>What your book remembers</summary><p className="book-recap">{book.memory.recap}</p>{book.memory.facts.length ? <ul>{book.memory.facts.map(fact => <li key={fact.id}><strong>{fact.name}</strong><span>{fact.fact}</span></li>)}</ul> : <p>No recurring details are saved.</p>}{book.memory.thread && <p><span className="note-label">UNFINISHED THREAD</span><br/>{book.memory.thread}</p>}</details>
    <Link className="text-link" to={path('/diary')}>Open Diary</Link>
  </section>;
  return <div className="page-content empty-page book-empty">
    <p className="eyebrow">A WORLD THAT GROWS WITH YOU</p>
    <div className="book-ornament" aria-hidden="true"><Icon name="book"/></div>
    <h1>Your first chapter can begin with any entry.</h1>
    <p className="intro">One day, a memory. The next, a world.</p>
    <p className="empty-description">Only the stories you choose will belong here. Saving a diary entry leaves this book untouched.</p>
    <Link className="button button--midnight" to={path('/diary')}>Open Diary <span aria-hidden="true">↗</span></Link>
    <Link id="sample-opener" className="text-link book-sample-link" to="/sample">Explore the fictional sample</Link>
  </div>;
}
