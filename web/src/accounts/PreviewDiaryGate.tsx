import { useEffect, useState, type ReactNode } from 'react';
import { useWorkspace } from '../app/WorkspaceContext';
import type { Diary } from '../storage';

/** A processing-profile update must not silently hide or replace the writer's existing demo diary. */
export function PreviewDiaryGate({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const { diary, profile, purpose, repository, refresh, sessions, volatileText } = useWorkspace();
  const owner = diary?.ownerId;
  const eligible = enabled && profile === 'sarvam' && purpose === 'personal' && Boolean(owner) && diary && !diary.setupComplete;
  const [checked, setChecked] = useState('');
  const [preview, setPreview] = useState<Diary | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    if (!eligible || !owner || !diary) return;
    const id = diary.diaryId; setError(''); setChecked('');
    void repository.findPreviewWorkspace(owner).then(value => {
      if (current) { setPreview(value ?? null); setChecked(id); }
    }).catch(() => { if (current) setError('Your earlier diary could not be checked. Its saved words have not been changed.'); });
    return () => { current = false; };
  }, [Boolean(eligible), diary?.diaryId, owner, repository, attempt]);
  if (!eligible || !diary || !owner) return children;
  if (checked !== diary.diaryId) return <section className="page-content"><p role={error ? 'alert' : 'status'}>{error || 'Checking your earlier diary…'}</p>{error && <button className="quiet-button" onClick={() => setAttempt(value => value + 1)}>Retry diary check</button>}</section>;
  if (!preview) return children;
  async function choose(move: boolean) {
    if (busy || !diary || !owner || !preview) return;
    if (volatileText || [...sessions.values()].some(session => session.needsProtection)) {
      setError('Save or copy your current words before moving the earlier diary.'); return;
    }
    setBusy(true); setError('');
    try {
      if (move) { await repository.movePreviewWorkspace(owner, preview.diaryId, diary.diaryId); sessions.clear(); }
      else await repository.completeSetup(diary.diaryId, '');
      await refresh();
    } catch { setError('The diary could not be changed. Both diaries are still kept here. Retry after checking other open tabs.'); }
    finally { setBusy(false); }
  }
  return <section className="page-content preview-diary-choice">
    <h1>Your earlier diary is still here</h1>
    <p>Your writing from the demo version is saved in this browser. Move it into this empty live diary to keep your originals, drafts, stories, chapters and preferences together.</p>
    <p className="field-help">This stays on this device and sends nothing to Sarvam. Automatic transcription is turned off for the live version until you choose it again. Starting a separate diary preserves the earlier copy.</p>
    <div className="inline-actions"><button className="button" disabled={busy} onClick={() => void choose(true)}>{busy ? 'Opening diary…' : 'Move my demo diary here'}</button><button className="quiet-button" disabled={busy} onClick={() => void choose(false)}>Start a separate diary</button></div>
    {error && <p role="alert" className="form-error">{error}</p>}
  </section>;
}
