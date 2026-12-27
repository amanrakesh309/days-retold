import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Capabilities } from '../../../contracts/api';
import { getCapabilities } from '../api/client';
import { Icon } from '../components/Icon';
import { ReaderExperience } from '../player/reading/ReaderExperience';
import type { Take } from '../storage';
import blueDoor from '../assets/blue-door.svg';
import './book.css';

export function FantasyReader({ take, chapterNumber, backTo, backState, backLabel, children, afterStory, capabilities }: {
  take: Take; chapterNumber?: number; backTo: string; backState?: unknown; backLabel?: string; children?: ReactNode; afterStory?: ReactNode; capabilities?: Capabilities | null;
}) {
  const titleId = useId();
  const [artwork, setArtwork] = useState(true);
  const [loadedCapabilities, setLoadedCapabilities] = useState<Capabilities | null>(null);
  useEffect(() => {
    if (capabilities !== undefined) return;
    const action = new AbortController();
    getCapabilities(action.signal).then(value => { if (!action.signal.aborted) setLoadedCapabilities(value); }).catch(() => undefined);
    return () => action.abort();
  }, [capabilities]);
  const badge = chapterNumber === undefined ? 'Preview' : `Chapter ${chapterNumber}`;
  return <article className="story-reader fantasy-reader" aria-labelledby={titleId}>
    <div className={`reader-illustration${artwork ? '' : ' reader-illustration--fallback'}`}>
      {artwork && <img src={blueDoor} alt="An illuminated blue door above quiet rooftops in a moonlit city." width="760" height="370" onError={() => setArtwork(false)}/>}
      <header className="reader-topbar"><Link className="back-link" to={backTo} state={backState}><Icon name="arrow"/>{backLabel ?? (chapterNumber === undefined ? 'Back to diary' : 'Back to my book')}</Link><span className="sample-badge">{badge}</span></header>
    </div>
    <div className="reader-content">
      <p className="eyebrow">EPIC FANTASY · {badge.toUpperCase()}</p>
      <div className="chapter-ornament" aria-hidden="true"><span/><Icon name="leaf"/><span/></div>
      <h1 id={titleId} lang={take.language === 'hi-IN' ? 'hi' : 'en'}>{take.title}</h1>
      <ReaderExperience key={take.takeId} take={take} afterStory={afterStory} capabilities={capabilities === undefined ? loadedCapabilities : capabilities}/>
      {children}
    </div>
  </article>;
}
