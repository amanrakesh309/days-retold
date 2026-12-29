import { useEffect, useState } from 'react';
import { useWorkspace } from '../app/WorkspaceContext';
import type { Diary } from '../storage';
import { useOptionalWriter } from './WriterContext';

export function LegacyDiaryNotice() {
  const writer = useOptionalWriter();
  const { diary, repository, profile, refresh, sessions, volatileText } = useWorkspace();
  const [legacy, setLegacy] = useState<Diary | null>(null); const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const owner = writer?.session?.account?.id;
  useEffect(() => {
    let active = true; setLegacy(null); setConfirmed(false);
    if (owner && profile && diary?.purpose === 'personal' && !diary.setupComplete)
      void repository.findLegacyWorkspace(profile).then(async value => value ?? (profile === 'sarvam' ? await repository.findPreviewWorkspace(owner) : undefined))
        .then(value => { if (active) setLegacy(value ?? null); }).catch(() => {});
    return () => { active = false; };
  }, [owner, profile, diary?.diaryId, diary?.setupComplete, diary?.purpose, repository]);
  if (!legacy || !diary || !profile || !owner || diary.setupComplete) return null;
  const preview = profile === 'sarvam' && legacy.profile === 'mock' && legacy.ownerId === owner;
  async function transfer() {
    if (!confirmed || busy || !diary || !profile || !owner || !legacy) return;
    if (volatileText || [...sessions.values()].some(session => session.needsProtection)) { setError('Save or copy your current words before moving the earlier diary.'); return; }
    setBusy(true); setError('');
    try {
      if (preview) await repository.movePreviewWorkspace(owner, legacy.diaryId, diary.diaryId);
      else await repository.claimLegacyWorkspace(profile, owner, legacy.diaryId, diary.diaryId);
      sessions.clear(); await refresh(); setLegacy(null);
    }
    catch { setError('The diary could not be moved. It may have changed in another tab. Both diaries are still kept here.'); }
    finally { setBusy(false); }
  }
  return <aside className="legacy-diary-notice" aria-label="Earlier local diary"><h2>An earlier diary is on this browser</h2><p>{preview ? 'Your writing from the demo version is still here. You can move it into this empty live diary. Originals, saved stories, chapters and preferences stay on this device; this sends nothing to Sarvam.' : 'It was saved before writer accounts. You can move it into this empty account if it belongs to you. The move stays on this device.'}</p><label><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} disabled={busy}/> {preview ? 'Move my demo diary into the live version.' : 'This earlier diary belongs to me.'}</label><div><button className="quiet-button" disabled={!confirmed || busy} onClick={() => void transfer()}>{busy ? 'Moving diary…' : 'Move my earlier diary here'}</button></div>{error && <p role="alert" className="form-error">{error}</p>}</aside>;
}
