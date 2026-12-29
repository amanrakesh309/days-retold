import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useRef, useState } from 'react';
import { liveQuery } from 'dexie';
import { Link, useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useWorkspace } from '../app/WorkspaceContext';
import type { BookSnapshot } from '../storage';
import { FantasyReader } from './FantasyReader';
import { BookMemory } from './BookMemory';
import { BookArtwork } from './BookArtwork';
import './book.css';
import './book-page.css';
import { artworkFor } from './artwork';

function addedDate(value: string, locale: string): string | null {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(date) : null;
}

export function Book() {
  const { t, locale } = useInterfaceLanguage();
  const { diary, repository, path } = useWorkspace();
  const location = useLocation();
  const [book, setBook] = useState<BookSnapshot | null>(null);
  const [error, setError] = useState('');
  const contents = useRef<HTMLElement>(null);
  const returnScroll = useRef(0);
  const requested = new URLSearchParams(location.search).get('chapter');
  const chapterNumber = requested && /^[1-9]\d*$/.test(requested) ? Number(requested) : null;
  useEffect(() => {
    setBook(null); setError('');
    if (!diary) return;
    const subscription = liveQuery(() => repository.getBookSnapshot(diary.diaryId)).subscribe({ next: setBook,
      error: () => { setBook(null); setError('Your book could not be opened. Your saved chapters have not been changed.'); } });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, repository]);
  useEffect(() => {
    const targetId = location.state?.returnFocus;
    if (requested || !book || book.diary.diaryId !== diary?.diaryId || typeof targetId !== 'string' || !/^chapter-[1-9]\d*-opener$/.test(targetId)) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(targetId);
      if (!target || !contents.current?.contains(target)) return;
      window.scrollTo(0, Math.max(0, Number(location.state?.returnScroll) || 0));
      target.focus({ preventScroll: true });
      const bounds = target.getBoundingClientRect();
      if (bounds.top < 8 || bounds.bottom > window.innerHeight - 8) target.scrollIntoView({ block: 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [book, requested, location.state, diary?.diaryId]);
  function chapterPath(number: number) {
    const query = new URLSearchParams(path('/book').split('?')[1]); query.set('chapter', String(number)); return `/book?${query}`;
  }
  if (error) return <section className="page-content book-page"><h1>{t("My Book")}</h1><p role="alert" className="form-error">{t(error)}</p><Link className="text-link" to={path('/diary')}>{t("Open Diary")}</Link></section>;
  if (!book || book.diary.diaryId !== diary?.diaryId) return <section className="page-content book-page"><p role="status">{t("Opening your book…")}</p></section>;
  if (requested) {
    const selected = book.chapters.find(item => item.chapter.number === chapterNumber);
    if (!selected) return <section className="page-content book-page"><h1>{t("This chapter is no longer in your book.")}</h1><p>{t("Your saved originals remain in Diary.")}</p><Link className="text-link" to={path('/book')}>{t("Back to my book")}</Link></section>;
    const index = book.chapters.indexOf(selected), previous = book.chapters[index - 1], next = book.chapters[index + 1];
    const backState = { returnFocus: `chapter-${selected.chapter.number}-opener`, returnScroll: returnScroll.current };
    return <div key={selected.take.takeId} className={`book-volume book-volume--${location.state?.pageTurn === 'previous' ? 'previous' : 'next'}`} role="region" aria-label={t("Saved storybook")}>
      <span className="book-binding" aria-hidden="true"><span/><span/><span/></span>
      <FantasyReader take={selected.take} chapterNumber={selected.chapter.number} memory={selected.chapter.memory} backTo={path('/book')} backState={backState}>
      <p className="book-page-count" role="status">{t("Page ")}{index + 1}{t(" of ")}{book.chapters.length}</p>
      <nav className="chapter-pagination" aria-label={t("Chapter navigation")}>
        {previous && <Link className="button button--secondary" to={chapterPath(previous.chapter.number)} state={{ pageTurn: 'previous' }}>{t("← Previous chapter")}</Link>}
        <Link className={next ? 'text-link' : 'button button--midnight'} to={path('/book')} state={backState}>{t("Back to contents")}</Link>
        {next && <Link className="button button--midnight" to={chapterPath(next.chapter.number)} state={{ pageTurn: 'next' }}>{t("Next chapter")}</Link>}
      </nav>
    </FantasyReader></div>;
  }
  if (book.memory && book.chapters.length) return <section className="page-content book-page" ref={contents}>
    <p className="eyebrow">{t("MY BOOK · ")}{book.chapters.length.toLocaleString(locale)} {book.chapters.length === 1 ? t("CHAPTER") : t("CHAPTERS")}</p>
    <div className="chapter-ornament" aria-hidden="true"><span/><Icon name="leaf"/><span/></div>
    <header className="book-cover"><BookArtwork kind="cover"/><div><h1>{book.memory.bookTitle}</h1><p className="book-alias">{book.memory.alias}</p><p className="book-cover-recap">{book.memory.recap}</p></div></header>
    <p className="field-help">{t("Only the fantasy chapters you confirm belong here. Your originals stay in Diary.")}</p>
    <nav className="book-chapters" aria-label={t("Chapters")}><ol>{book.chapters.map(({ chapter, take }) => {
      const date = addedDate(chapter.acceptedAt, locale);
      return <li key={chapter.number}><Link id={`chapter-${chapter.number}-opener`} to={chapterPath(chapter.number)} aria-label={`${t("Chapter {number}", { number: chapter.number })} · ${take.title}`} aria-describedby={date ? `chapter-${chapter.number}-added` : undefined} onClick={() => { returnScroll.current = window.scrollY; }}>
        <span className="chapter-index" aria-hidden="true">{chapter.number}.</span>
        <img className="chapter-thumbnail" src={artworkFor(book.diary.bookArtwork).src} alt="" width="88" height="72" loading="lazy" style={{ objectPosition: `${20 + (chapter.number % 3) * 25}% center` }}/>
        <span className="chapter-copy" aria-hidden="true"><span className="chapter-heading"><strong>{take.title}</strong>{date && <time className="chapter-added" id={`chapter-${chapter.number}-added`} dateTime={chapter.acceptedAt}>{t("Added ")}{date}</time>}</span><span className="chapter-teaser">{take.scene}</span></span>
        <span className="chapter-arrow" aria-hidden="true">›</span>
      </Link></li>;
    })}</ol></nav>
    <BookMemory memory={book.memory}/>
    <Link className="button book-diary-action" to={path('/diary')}>{t("Open Diary")}</Link>
  </section>;
  return <div className="page-content empty-page book-empty">
    <p className="eyebrow">{t("A WORLD THAT GROWS WITH YOU")}</p>
    <BookArtwork kind="empty"/>
    <h1>{t("Your first chapter can begin with any entry.")}</h1>
    <p className="empty-description">{t("One confirmed fantasy chapter starts your book. There is no minimum number of entries. Open a saved entry in Diary, create a fantasy retelling, then choose Add to my book.")}</p>
    <Link className="button button--midnight" to={path('/diary')}>{t("Open Diary ")}<span aria-hidden="true">↗</span></Link>
    <Link id="sample-opener" className="text-link book-sample-link" to="/sample">{t("Explore the fictional sample")}</Link>
  </div>;
}
