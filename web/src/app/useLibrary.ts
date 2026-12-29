import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { useWorkspace } from './WorkspaceContext';
import type { LibrarySnapshot } from '../storage/repository';

export function useLibrary() {
  const { diary, repository, unavailable } = useWorkspace();
  const [result, setResult] = useState<{ id: string; snapshot: LibrarySnapshot | null; error: boolean } | null>(null);
  useEffect(() => {
    if (!diary) return;
    const id = diary.diaryId;
    const subscription = liveQuery(() => repository.getLibrarySnapshot(id)).subscribe({
      next: snapshot => setResult({ id, snapshot, error: false }), error: () => setResult({ id, snapshot: null, error: true }),
    });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, repository]);
  const current = result?.id === diary?.diaryId ? result : null;
  return { library: current?.snapshot ?? null, error: unavailable || (current?.error ?? false), loading: !unavailable && !current };
}
