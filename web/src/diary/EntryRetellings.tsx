import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { liveQuery } from 'dexie';
import { useWorkspace } from '../app/WorkspaceContext';
import type { Take } from '../storage';
import { rememberDiaryPosition, storyPath } from './story-path';
import './saved-entry.css';

export function EntryRetellings({ entryId, children }: { entryId: string; children?: ReactNode }) {
  const { diary, repository, path, purpose } = useWorkspace(); const [takes, setTakes] = useState<Take[]>([]);
  useEffect(() => { if (!diary) return; const subscription = liveQuery(() => repository.listTakes(diary.diaryId, entryId)).subscribe({ next: setTakes, error: () => setTakes([]) }); return () => subscription.unsubscribe(); }, [diary?.diaryId, entryId, repository]);
  return <div className="entry-retellings">
    <div className="saved-entry-actions">
      {purpose !== 'sample' && <Link id="twist-opener" className="button" to={storyPath(path('/diary', entryId), 'review', 'fantasy')} onClick={() => rememberDiaryPosition(path('/diary', entryId))}>Twist this <span aria-hidden="true">→</span></Link>}
      {children}
    </div>
    {takes.length > 0 && <nav className="retelling-links" aria-label="Saved retellings">{takes.map(take => <Link key={take.takeId} id={`retelling-${take.style}-opener`} className="text-link" to={storyPath(path('/diary', entryId), 'story', take.style)} onClick={() => rememberDiaryPosition(path('/diary', entryId))}>{take.style === 'fantasy' ? 'Read epic fantasy' : 'Read dry comedy'}</Link>)}</nav>}
  </div>;
}
