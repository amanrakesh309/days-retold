import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { Link, useLocation } from 'react-router-dom';
import { useWorkspace } from '../app/WorkspaceContext';
import type { BookSnapshot } from '../storage';
import { FantasyReader } from './FantasyReader';
import { diaryPosition, storyPath } from '../diary/story-path';
import sample from '../../../fixtures/blue-door-comparison.json';

export function SampleReader() {
  const { t } = useInterfaceLanguage();
  const { diary, repository, path, unavailable } = useWorkspace();
  const { search } = useLocation();
  const [book, setBook] = useState<BookSnapshot | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    setBook(null); setError(false);
    if (!diary) return;
    const subscription = liveQuery(() => repository.getBookSnapshot(diary.diaryId)).subscribe({ next: setBook, error: () => setError(true) });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, repository]);
  if (unavailable || error || (book && !book.chapters.length)) return <article className="page-content sample-fallback">
    <p className="eyebrow">{t("PREPARED FICTIONAL SCENE")}</p><h1>{sample.title}</h1><p className="story-prose">{sample.scene}</p>
    <p className="field-help" role="status">{unavailable || error ? t("Local storage is unavailable. This read-only example stays separate from your diary; sample playback needs working local storage.") : t("This sample copy has no accepted chapters. Reset sample to restore the two prepared chapters. Your personal diary stays untouched.")}</p>
    <Link className="text-link" to={path('/diary')}>{t("Back to diary")}</Link>
  </article>;
  if (!book || book.diary.diaryId !== diary?.diaryId) return <section className="page-content opening-page"><p role="status">{t("Opening the saved sample…")}</p></section>;
  const query = new URLSearchParams(search);
  const requested = query.get('chapter');
  const requestedEntry = query.get('entry');
  const selected = requested ? book.chapters.find(row => String(row.chapter.number) === requested)
    : requestedEntry ? book.chapters.find(row => row.chapter.entryId === requestedEntry) : book.chapters.at(-1);
  if (!selected) return <section className="page-content empty-page"><h1>{t("This sample chapter is no longer here.")}</h1><p>{t("Your changes are saved in this sample copy. Reset sample to restore the prepared book.")}</p><Link className="text-link" to={path('/diary')}>{t("Back to diary")}</Link></section>;
  const index = book.chapters.indexOf(selected), previous = book.chapters[index - 1], next = book.chapters[index + 1];
  const from = path('/diary', selected.chapter.entryId);
  return <FantasyReader key={selected.take.takeId} take={selected.take} chapterNumber={selected.chapter.number} memory={selected.chapter.memory} backTo={from} backLabel={t("Back to diary")}
    backState={{ returnFocus: 'sample-opener', returnScroll: diaryPosition(from) }} capabilities={null} beforeStory={book.chapters.length > 1 && <nav className="sample-chapter-tabs" aria-label={t("Choose a sample chapter")}>{book.chapters.map(({ chapter, take }) => <Link key={chapter.number} to={`/sample?chapter=${chapter.number}`} aria-current={chapter.number === selected.chapter.number ? 'page' : undefined}>{take.title}</Link>)}</nav>}>
    <p className="sample-disclosure">{t("Sample · saved scenes and audio. The words, translations and local system speech were prepared from fiction. Browsing makes no provider request.")}</p>
    <details className="source-entry"><summary>{t("The moment behind the story")}</summary><p className="note-label">{t("FICTIONAL ORIGINAL")}</p><blockquote>“{selected.take.reviewedExcerpt}”</blockquote></details>
    <nav className="chapter-pagination" aria-label={t("Sample chapters")}>
      {previous && <Link className="text-link" to={`/sample?chapter=${previous.chapter.number}`}>{t("← Previous chapter")}</Link>}
      <span className="field-help">{t("Chapter ")}{selected.chapter.number}{t(" of ")}{book.chapters.length}</span>
      {next && <Link className="text-link" to={`/sample?chapter=${next.chapter.number}`}>{t("Next chapter →")}</Link>}
    </nav>
    <div className="story-actions"><Link className="text-link" to={storyPath(from, 'story', 'comedy')}>{t("Read dry comedy")}</Link><Link className="text-link" to={path('/book')}>{t("Open sample book")}</Link></div>
    <div className="sample-personal-action"><Link className="text-link" to="/">{t("Start my own diary ")}<span aria-hidden="true">→</span></Link><p className="field-help">{t("Your personal diary stays separate.")}</p></div>
    <Link className="text-link" to={from} state={{ returnFocus: 'sample-opener', returnScroll: diaryPosition(from) }}>{t("Return to the diary")}</Link>
  </FantasyReader>;
}
