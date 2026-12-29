import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { liveQuery } from 'dexie';
import { useWorkspace } from '../app/WorkspaceContext';
import type { Take } from '../storage';
import { rememberDiaryPosition, storyPath } from './story-path';
import blueDoor from '../assets/ink/garden-doors.png';
import cityOfKites from '../assets/ink/city-of-kites-ink.png';
import { Icon } from '../components/Icon';
import { ChapterInfo } from './ChapterInfo';
import './saved-entry.css';

function RetellingThumbnail({ style }: { style: Take['style'] }) {
  const [unavailable, setUnavailable] = useState(false);
  return <span className={`retelling-thumbnail retelling-thumbnail--${style}`} aria-hidden="true">
    {unavailable ? <Icon name={style === 'fantasy' ? 'book' : 'diary'}/> : <img src={style === 'fantasy' ? blueDoor : cityOfKites} alt="" width="96" height="68" loading="lazy" decoding="async" onError={() => setUnavailable(true)}/>}
  </span>;
}

export function TwistEntryLink({ entryId }: { entryId: string }) {
  const { t } = useInterfaceLanguage();
  const { path, purpose, diary, repository } = useWorkspace();
  const key = `${diary?.diaryId}:${entryId}`;
  const [status, setStatus] = useState<{ key: string; retwist: boolean } | null>(null);
  useEffect(() => {
    if (!diary || purpose === 'sample') return;
    const diaryId = diary.diaryId;
    const subscription = liveQuery(async () => {
      const [entry, takes] = await Promise.all([repository.getEntry(diaryId, entryId), repository.listTakes(diaryId, entryId)]);
      return { key: `${diaryId}:${entryId}`, retwist: Boolean(entry && takes.some(take => take.diaryId === diaryId && take.entryId === entryId && take.sourceRevision === entry.revision)) };
    }).subscribe({ next: setStatus, error: () => setStatus(null) });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, entryId, purpose, repository]);
  if (purpose === 'sample') return null;
  const retwist = status?.key === key && status.retwist;
  return <Link id="twist-opener" className="text-link" to={storyPath(path('/diary', entryId), 'review', 'fantasy')} onClick={() => rememberDiaryPosition(path('/diary', entryId))}>{retwist ? t('Retwist') : t("Twist this ")}</Link>;
}

export function EntryRetellings({ entryId, children, variant = 'saved', footerNavigation, showActions = true }: {
  entryId: string; children?: ReactNode; variant?: 'saved' | 'diary'; footerNavigation?: ReactNode; showActions?: boolean;
}) {
  const { t } = useInterfaceLanguage();
  const { diary, repository, path, purpose } = useWorkspace();
  const [listing, setListing] = useState<{ key: string; takes: Take[]; chapter: number | null; revision: number } | null>(null);
  const [loadError, setLoadError] = useState(false);
  const selectionKey = `${diary?.diaryId}:${entryId}`;
  const current = listing?.key === selectionKey ? listing : null;
  const takes = current?.takes ?? [], chapterNumber = current?.chapter ?? null, bookRevision = current?.revision ?? 0;
  useEffect(() => {
    if (!diary) return;
    setLoadError(false);
    const subscription = liveQuery(async () => { const book = await repository.getBookSnapshot(diary.diaryId); return { key: `${diary.diaryId}:${entryId}`, takes: await repository.listTakes(diary.diaryId, entryId), chapter: book.chapters.find(row => row.chapter.entryId === entryId)?.chapter.number ?? null, revision: book.diary.bookRevision }; }).subscribe({ next: value => { setListing(value); setLoadError(false); }, error: () => { setListing(null); setLoadError(true); } });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, entryId, repository]);
  const diaryView = variant === 'diary';
  const visibleTakes = takes.filter(take => take.entryId === entryId && take.diaryId === diary?.diaryId)
    .sort((a, b) => a.style === b.style ? 0 : a.style === 'fantasy' ? -1 : 1);
  const fantasy = visibleTakes.find(take => take.style === 'fantasy');
  const updateNeeded = Boolean(fantasy && fantasy.baseBookRevision !== bookRevision && !chapterNumber);
  const bookPath = `${path('/book')}${path('/book').includes('?') ? '&' : '?'}chapter=${chapterNumber}`;
  const chapterAction = diaryView && purpose !== 'sample' && (!current ? <p className="field-help" role="status">{loadError ? t("Book actions could not be loaded. Your saved original is still here.") : t("Checking your book preview…")}</p> : <div className="diary-book-action">
    <ChapterInfo key={`${selectionKey}:${chapterNumber}:${updateNeeded}:${fantasy?.takeId ?? ''}`}>{chapterNumber ? t("This fantasy retelling is already in your book.") : updateNeeded ? t("Your book changed after this preview. Review and update the retelling before adding it.") : fantasy ? t("Review what this fantasy will remember, then confirm the chapter.") : t("Create a fantasy retelling, then review and confirm it. One chapter is enough to start your book.")}{t(" Dry comedy stays in Diary.")}</ChapterInfo>
    {chapterNumber ? <Link className="button button--midnight" to={bookPath}><Icon name="book"/>{t("Read chapter ")}{chapterNumber}</Link>
      : <Link id="book-opener" className="button button--midnight" to={storyPath(path('/diary', entryId), fantasy && !updateNeeded ? 'story' : 'review', 'fantasy')}
        state={{ diaryOpener: 'book-opener', openBookReview: Boolean(fantasy && !updateNeeded) }} onClick={() => rememberDiaryPosition(path('/diary', entryId))}><Icon name="book"/>{updateNeeded ? t("Update book preview") : fantasy ? t("Add to my book") : t("Make a book chapter")}</Link>}

  </div>);
  const actions = <div className="saved-entry-actions">
    {children}
    <TwistEntryLink entryId={entryId}/>
  </div>;
  const retellings = visibleTakes.length > 0 && <nav className="retelling-links" aria-label={t("Saved retellings")}>
    <p className="retelling-heading">{t("Another telling")}</p>
    {visibleTakes.map(take => <Link key={take.takeId} id={`retelling-${take.style}-opener`} data-action-hint="open-story" className="text-link" state={{ diaryOpener: `retelling-${take.style}-opener` }} aria-describedby={`retelling-title-${take.takeId}`} to={storyPath(path('/diary', entryId), 'story', take.style)} onClick={() => rememberDiaryPosition(path('/diary', entryId))}>
      <RetellingThumbnail style={take.style}/>
      <span className="retelling-copy"><span className="retelling-style">{take.style === 'fantasy' ? t("Read epic fantasy") : t("Read dry comedy")}</span><span id={`retelling-title-${take.takeId}`} className="retelling-title" aria-hidden="true">{take.title}</span></span>
      <span className="retelling-arrow" aria-hidden="true">›</span>
    </Link>)}
  </nav>;
  return <div className={`entry-retellings${diaryView ? ' entry-retellings--diary' : ''}`}>
    {diaryView ? <>{retellings}<div className={`diary-entry-footer${footerNavigation ? ' diary-entry-footer--paged' : ''}`}>{footerNavigation ?? children}{chapterAction}</div></> : <>{showActions && actions}{retellings}</>}
  </div>;
}
