import type { ServerProfile } from '../../../../contracts/api';
import type { DraftSession } from '../../app/draft-session';
import type { DiaryRepository } from '../../storage';
async function waitForOwnWrites(session: DraftSession, signal?: AbortSignal): Promise<void> {
  if (!session.pending || signal?.aborted) return;
  await new Promise<void>(resolve => {
    let unsubscribe: () => void = () => undefined;
    const finish = () => { unsubscribe(); signal?.removeEventListener('abort', finish); resolve(); };
    unsubscribe = session.subscribe(() => { if (!session.pending || session.error || session.committed || session.saving) finish(); });
    signal?.addEventListener('abort', finish, { once: true });
    if (!session.pending || signal?.aborted) finish();
  });
}
/** Own queued typing may settle; another tab's original or draft revision never becomes this recording's source. */
export async function isCurrentDraft(repository: DiaryRepository, session: DraftSession, profile: ServerProfile | null, signal?: AbortSignal): Promise<boolean> {
  try {
    while (!signal?.aborted) {
      if (!profile || session.committed || session.saving || session.error) return false;
      await waitForOwnWrites(session, signal);
      if (signal?.aborted || session.committed || session.saving || session.error) return false;
      const expected = { ...session.entry };
      const [current, owner] = await Promise.all([repository.getEntry(expected.diaryId, expected.entryId), repository.getDiary(expected.diaryId)]);
      if (signal?.aborted || session.committed || session.saving || session.error) return false;
      if (session.pending || session.entry.revision !== expected.revision || session.entry.draftRevision !== expected.draftRevision) continue;
      return Boolean(owner && owner.profile === profile && current && current.revision === expected.revision && current.draftRevision === expected.draftRevision);
    }
  } catch { /* An unavailable source must never allow an upload or insertion. */ }
  return false;
}
