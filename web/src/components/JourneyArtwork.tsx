import { useState } from 'react';
import { Icon } from './Icon';
import blueDoor from '../assets/ink/garden-doors.png';
import cityOfKites from '../assets/ink/city-of-kites-ink.png';
import quietBook from '../assets/ink/open-journal.png';

const artwork = {
  door: { src: blueDoor, width: 1774, height: 887 },
  kites: { src: cityOfKites, width: 1536, height: 1024 },
  book: { src: quietBook, width: 1254, height: 1254 },
};

/** Supporting art never carries a label, instruction or saved story content. */
export function JourneyArtwork({ kind, className = '' }: { kind: keyof typeof artwork; className?: string }) {
  const [failedSource, setFailedSource] = useState('');
  const item = artwork[kind];
  return <div className={`journey-art journey-art--${kind} ${className}`} aria-hidden="true">
    {failedSource === item.src ? <Icon name="book"/> : <img {...item} alt="" decoding="async" onError={() => setFailedSource(item.src)}/>}
  </div>;
}
