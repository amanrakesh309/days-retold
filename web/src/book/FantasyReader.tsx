import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Capabilities } from '../../../contracts/api';
import { getCapabilities } from '../api/client';
import { Icon } from '../components/Icon';
import { ReaderExperience } from '../player/reading/ReaderExperience';
import type { MemorySnapshot, Take } from '../storage';
import { artworkFor } from './artwork';
import { useWorkspace } from '../app/WorkspaceContext';
import { BookMemory } from './BookMemory';
import './book.css';
import './reader-layout.css';

export function FantasyReader({ take, chapterNumber, backTo, backState, backLabel, children, beforeStory, afterStory, capabilities, memory }: {
  take: Take; chapterNumber?: number; backTo: string; backState?: unknown; backLabel?: string; children?: ReactNode; beforeStory?: ReactNode; afterStory?: ReactNode; capabilities?: Capabilities | null; memory?: MemorySnapshot;
}) {
  const { t } = useInterfaceLanguage();
  const titleId = useId();
  const { diary, path } = useWorkspace();
  const illustration = artworkFor(diary?.bookArtwork);
  const [artwork, setArtwork] = useState(true);
  const [loadedCapabilities, setLoadedCapabilities] = useState<Capabilities | null>(null);
  useEffect(() => {
    if (capabilities !== undefined) return;
    const action = new AbortController();
    getCapabilities(action.signal).then(value => { if (!action.signal.aborted) setLoadedCapabilities(value); }).catch(() => undefined);
    return () => action.abort();
  }, [capabilities]);
  const badge = chapterNumber === undefined ? t('Preview') : t('Chapter {number}', { number: chapterNumber });
  return <article className={`story-reader fantasy-reader${chapterNumber === undefined ? ' fantasy-reader--preview' : ' fantasy-reader--chapter'}`} aria-labelledby={titleId}>
    <div className={`reader-illustration${artwork ? '' : ' reader-illustration--fallback'}`}>
      {artwork && <img key={illustration.src} src={illustration.src} alt={t(illustration.alt)} width="1774" height="887" onError={() => setArtwork(false)}/>}
      <header className="reader-topbar"><Link className="back-link" to={backTo} state={backState}><Icon name="arrow"/>{backLabel ?? (chapterNumber === undefined ? t("Back to diary") : t("Back to my book"))}</Link><span className="sample-badge">{badge}</span></header>
    </div>
    <div className="reader-content">
      <div className="chapter-ornament" aria-hidden="true"><span/><Icon name="leaf"/><span/></div>
      <p className="eyebrow">{chapterNumber === undefined ? t("EPIC FANTASY") : memory?.bookTitle ?? t("EPIC FANTASY")} · {badge.toUpperCase()}</p>
      {beforeStory}
      <ReaderExperience titleId={titleId} key={take.takeId} take={take} afterStory={<>{afterStory}{chapterNumber !== undefined && <p className="chapter-original-link"><Link className="text-link" to={path('/diary', take.entryId)} state={{ diaryEntryTurn: true }}><Icon name="diary"/>{t('View original diary entry')}</Link></p>}</>} capabilities={capabilities === undefined ? loadedCapabilities : capabilities}/>
      {memory && <BookMemory memory={memory}/>}
      {children}
    </div>
  </article>;
}
