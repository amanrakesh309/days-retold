import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useWorkspace } from './WorkspaceContext';
import './WorkspaceControls.css';

export function WorkspaceControls({ banner = false }: { banner?: boolean }) {
  const { diary, purpose, profile, repository, setDiary, sessions, clearVolatileBuffers } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const sample = purpose === 'sample';
  async function reset() {
    if (!diary || !profile || busy) return;
    setBusy(true); setError('');
    try {
      const next = await repository.resetWorkspace(profile, purpose, diary.diaryId);
      for (const key of sessions.keys()) if (key.startsWith(`${diary.diaryId}:`)) sessions.delete(key);
      clearVolatileBuffers(); setDiary(next); setConfirm(false); navigate(sample ? '/sample' : '/');
    } catch { setError('This diary could not be cleared. Nothing has been changed. Please reopen it and try again.'); }
    finally { setBusy(false); }
  }
  if (banner && !sample) return null;
  if (!banner && (sample || !diary?.setupComplete)) return null;
  return <>
    {banner ? <aside className="sample-workspace"><strong>Fictional sample</strong><span>Saved scenes and local sample speech. A separate diary for exploring.</span><div><Link className="quiet-button" to="/">Leave sample</Link><button className="quiet-button" disabled={!diary} onClick={() => setConfirm(true)}>Reset sample</button></div></aside> : <div className="diary-privacy"><p>Saved only in this browser. Shared profiles can see this diary.</p><details className="diary-options"><summary>Diary options</summary><button className="quiet-button danger-link" onClick={() => setConfirm(true)}>Clear my diary</button></details></div>}
    {confirm && <ConfirmDialog title={sample ? 'Reset the sample?' : 'Clear this diary?'} confirmLabel={sample ? 'Reset sample' : 'Clear diary'} busy={busy} onCancel={() => setConfirm(false)} onConfirm={() => void reset()}><p>{sample ? 'This removes your changes in the sample and restores the two prepared fictional chapters, originals and translations. Your personal diary stays untouched.' : 'This removes this diary’s world setting, drafts, originals, stories and saved audio from this browser. Setup will return. The sample diary stays untouched.'}</p><p className="confirmation-note">This cannot be undone here. It does not promise deletion of material already sent to an external provider.</p>{error && <p role="alert" className="form-error">{error}</p>}</ConfirmDialog>}
  </>;
}
