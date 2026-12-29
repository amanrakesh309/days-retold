import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { useWorkspace } from './WorkspaceContext';
import type { Entry } from '../storage';

export function useDiaryPages() {
  const { diary, repository } = useWorkspace();
  const [result, setResult] = useState<{ id: string; pages: Entry[]; error: boolean } | null>(null);
  useEffect(() => {
    if (!diary) return;
    const id = diary.diaryId;
    const subscription = liveQuery(() => repository.getDiaryPages(id)).subscribe({
      next: pages => setResult({ id, pages, error: false }),
      error: () => setResult({ id, pages: [], error: true }),
    });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, repository]);
  const current = result?.id === diary?.diaryId ? result : null;
  return { pages: current?.pages ?? [], loading: !current, error: current?.error ?? false };
}
