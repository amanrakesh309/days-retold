import { useState } from 'react';
import { Icon } from '../components/Icon';
import quietBook from '../assets/ink/open-journal.png';
import { artworkFor } from './artwork';
import { useWorkspace } from '../app/WorkspaceContext';

export function BookArtwork({ kind }: { kind: 'cover' | 'empty' }) {
  const { diary } = useWorkspace();
  const [unavailable, setUnavailable] = useState(false);
  return <div className={`book-art book-art--${kind}`} aria-hidden="true">
    {unavailable ? <Icon name="book"/> : <img src={kind === 'cover' ? artworkFor(diary?.bookArtwork).src : quietBook} alt="" width={kind === 'cover' ? 1774 : 1254} height={kind === 'cover' ? 887 : 1254} decoding="async" onError={() => setUnavailable(true)}/>}
  </div>;
}
