import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useWorkspace } from '../app/WorkspaceContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Entry } from '../storage';
import { DiaryDate } from './DiaryDate';
import { EntryEditor } from './EntryEditor';
import { EntryRetellings } from './EntryRetellings';
import { StoryFlow } from './StoryFlow';

export function Diary() {
  const { diary, repository, path, sessions, purpose, unavailable } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const selectedId = new URLSearchParams(location.search).get('entry');
  const storyView = new URLSearchParams(location.search).get('view');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [editing, setEditing] = useState(false);
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!diary) return;
    setEntries([]); setError('');
    const subscription = liveQuery(() => repository.listEntries(diary.diaryId)).subscribe({
      next: setEntries,
      error: () => setError('Your diary could not be opened. Your saved words have not been changed.'),
    });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, repository]);
  useEffect(() => { setEditing(false); setRemove(false); }, [selectedId, diary?.diaryId]);
  const visibleEntries = entries.filter(entry => entry.diaryId === diary?.diaryId);
  const selected = visibleEntries.find(entry => entry.entryId === selectedId) ?? (selectedId ? undefined : visibleEntries[0]);
  function beginEdit() {
    if (!selected) return;
    const key = `${selected.diaryId}:${selected.entryId}`;
    const previous = sessions.get(key);
    if (previous?.committed && !previous.needsProtection) sessions.delete(key);
    setEditing(true);
  }
  async function deleteSelected() {
    if (!selected || busy) return;
    setBusy(true); setError('');
    try {
      await repository.deleteEntry(selected.diaryId, selected.entryId, selected.revision);
      sessions.delete(`${selected.diaryId}:${selected.entryId}`);
      setRemove(false); navigate(path('/diary'));
    } catch { setError('This entry could not be deleted. It may have changed in another tab or belong to a chapter.'); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    if (storyView || !selected || location.state?.returnFocus !== 'twist-opener') return;
    const frame = requestAnimationFrame(() => { document.getElementById('twist-opener')?.focus({ preventScroll: true }); window.scrollTo(0, location.state?.returnScroll ?? 0); });
    return () => cancelAnimationFrame(frame);
  }, [selected?.entryId, storyView, location.state]);
  if (selectedId && (storyView === 'review' || storyView === 'story')) return <StoryFlow entryId={selectedId}/>;
  if (editing && selected) return <div className="page-content today-page"><EntryEditor key={selected.entryId} entry={selected} editing onCancel={() => setEditing(false)} onDone={() => { sessions.delete(`${selected.diaryId}:${selected.entryId}`); setEditing(false); }}/></div>;
  return <section className="page-content diary-page">
    <p className="eyebrow">THE WORDS YOU KEEP</p><h1>Your days, in your own words.</h1>
    <div className="diary-heading-actions"><p className="intro">A place for the things you want to remember.</p><Link className="text-link" to={path('/today')}>{diary?.setupComplete ? 'Write today' : 'Start my diary'}</Link></div>
    {(error || unavailable) && <p className="form-error" role="alert">{error || 'Storage is unavailable. Your saved diary could not be opened.'}</p>}
    {visibleEntries.length ? <div className="diary-spread">
      <nav className="entry-list" aria-label="Diary entries">{visibleEntries.map(entry => <Link key={entry.entryId} to={path('/diary', entry.entryId)} aria-current={selected?.entryId === entry.entryId ? 'true' : undefined}><time dateTime={entry.localDate}>{new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(`${entry.localDate}T12:00:00`))}</time><span>{entry.originalText?.split('\n').find(line => line.trim()) || 'Untitled entry'}</span>{entry.draftText !== null && <small>Unfinished edit</small>}</Link>)}</nav>
      {selected ? <article className="saved-entry" aria-label="Saved original"><DiaryDate date={selected.localDate}/><p className="note-label">{purpose === 'sample' ? 'FICTIONAL ORIGINAL' : 'YOUR ORIGINAL'}</p><p className="original-prose">{selected.originalText}</p><EntryRetellings entryId={selected.entryId}/><div className="entry-menu"><button className="quiet-button" onClick={beginEdit}>{selected.draftText !== null ? 'Resume edit' : 'Edit'}</button><button className="quiet-button danger-link" onClick={() => setRemove(true)}>Delete</button></div>{purpose === 'sample' && <Link id="sample-opener" className="text-link" to="/sample">Read the prepared sample scene <span aria-hidden="true">→</span></Link>}</article> : <p className="empty-description">That entry is no longer here. Choose a saved page from your diary.</p>}
    </div> : <div className="diary-empty"><div className="quiet-rule" aria-hidden="true"/><p className="empty-description">Your first saved entry will appear here. A draft stays on Today until you choose Save entry.</p><Link className="text-link" to={path('/today')}>Open today’s page <span aria-hidden="true">→</span></Link></div>}
    {remove && selected && <ConfirmDialog title="Delete this entry?" confirmLabel="Delete entry" busy={busy} onCancel={() => setRemove(false)} onConfirm={() => void deleteSelected()}><p>This removes the original from {selected.localDate} and its related retellings and audio from this diary. Your other entries stay.</p>{error && <p role="alert" className="form-error">{error}</p>}</ConfirmDialog>}
  </section>;
}
