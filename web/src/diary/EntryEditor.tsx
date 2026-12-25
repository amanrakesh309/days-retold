import { useEffect, useReducer, useState } from 'react';
import { Link } from 'react-router-dom';
import { useWorkspace } from '../app/WorkspaceContext';
import { DraftSession } from '../app/draft-session';
import type { CorrectionGuard, Entry } from '../storage';
import { CorrectionImpact } from './CorrectionImpact';
import { DiaryDate } from './DiaryDate';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EntryRetellings } from './EntryRetellings';
import { RecordingPanel } from '../player/recording/RecordingPanel';
import { isCurrentDraft } from '../player/recording/draft-guard';

export function EntryEditor({ entry, editing = false, onCancel, onNew, onDone }: {
  entry: Entry; editing?: boolean; onCancel?(): void; onNew?(): void; onDone?(): void;
}) {
  const { repository, sessions, path, volatileText, setVolatileText, refresh, profile, purpose } = useWorkspace();
  const key = `${entry.diaryId}:${entry.entryId}`;
  const [session] = useState(() => {
    const stored = sessions.get(key);
    if (stored) return stored;
    const next = new DraftSession(repository, entry);
    sessions.set(key, next);
    return next;
  });
  const [, render] = useReducer(value => value + 1, 0);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState('');
  const [reopen, setReopen] = useState(false);
  const [impact,setImpact]=useState<CorrectionGuard|null>(null);
  useEffect(() => session.subscribe(render), [session]);
  useEffect(() => {
    if (volatileText) { session.change(volatileText); setVolatileText(''); }
  }, [session, volatileText, setVolatileText]);
  async function cancel() {
    try { await session.discard(); sessions.delete(key); onCancel?.(); }
    catch { setActionError('Your edit could not be discarded. Your words are still here; copy them before leaving.'); }
  }
  async function save(confirmed?:CorrectionGuard) {
    if(session.saving) return;
    setActionError('');
    try {
      const review=confirmed ?? await session.previewCorrection();
      if(!confirmed && session.text!==session.entry.originalText && review.count>0) {setImpact(review);return;}
      await session.save(review);
      if(session.committed) setImpact(null);
      else if(confirmed) {
        setActionError(session.error ?? 'This correction could not be saved. Review the impact before trying again.');
        const updated=await session.previewCorrection();setImpact(updated);
      }
    } catch {setActionError('The entry or book changed, or storage is unavailable. Your edited words are still here. Review the impact again before saving.');}
  }
  return <section className="entry-editor">
    <DiaryDate date={entry.localDate}/>
    <h1>{editing ? 'A little room to revise.' : 'What stayed with you today?'}</h1>
    {session.committed ? <>
      <p role="status" className="save-status saved">Entry saved</p>
      <p className="original-prose">{session.text}</p>
      <p className="local-explanation">Kept in this browser, in your own words. You choose whether to turn it into a story.</p>
      <EntryRetellings entryId={session.entry.entryId}/>
      <div className="editor-actions">{onNew && <button className="button" onClick={onNew}>New entry</button>}{onDone ? <button className="quiet-button" onClick={onDone}>Done</button> : <Link className="text-link" to={path('/diary', session.entry.entryId)}>Done</Link>}</div>
    </> : <>
      {editing && <p className="editing-note">Your saved original stays unchanged until you choose Save changes.</p>}
      <label className="sr-only" htmlFor={`entry-${entry.entryId}`}>What stayed with you today?</label>
      <textarea id={`entry-${entry.entryId}`} className="diary-writing" value={session.text} onChange={event => session.change(event.target.value)} disabled={session.saving} placeholder="A conversation. A small victory. A thought you don’t want to lose…" spellCheck rows={8}/>
      <p role="status" className="save-status">{session.saving ? 'Saving entry…' : session.pending ? 'Saving draft…' : session.error ? 'Not saved' : session.text && !session.dirty ? 'Draft saved' : 'Your words stay in this browser.'}</p>
      {!impact && (session.error || actionError) && <div className="save-error" role="alert"><p>{session.error || actionError}</p><div className="inline-actions"><button className="quiet-button" onClick={() => void save()}>Retry save</button><button className="quiet-button" onClick={() => { if (!navigator.clipboard) { setActionError('Copy is unavailable here. Select your words and copy them manually.'); return; } void navigator.clipboard.writeText(session.text).then(() => setCopied(true)).catch(() => setActionError('Copy was blocked. Select your words and copy them manually.')); }}>Copy your words</button><button className="quiet-button" onClick={() => setReopen(true)}>Reopen diary</button></div>{copied && <p>Copied.</p>}</div>}
      {purpose === 'personal' && <RecordingPanel profile={profile} sourceKey={`${session.entry.diaryId}:${session.entry.entryId}:${session.entry.revision}`} disabled={session.saving} isCurrent={signal => isCurrentDraft(repository, session, profile, signal)} onInsert={transcript => { session.change(session.text ? `${session.text}\n\n${transcript}` : transcript); document.getElementById(`entry-${session.entry.entryId}`)?.focus(); }}/>}
      <div className="editor-actions"><span className="local-caption">No AI request. Just your diary.</span><button className="button" disabled={session.saving || !session.text.trim()} onClick={() => void save()}>{editing ? 'Save changes' : 'Save entry'}</button>{editing && <button className="quiet-button" onClick={() => void cancel()} disabled={session.saving}>Cancel edit</button>}</div>
    </>}
    {impact && <ConfirmDialog title="Save changes and update your book?" confirmLabel="Save and remove chapters" busy={session.saving} onCancel={()=>setImpact(null)} onConfirm={()=>void save(impact)}><CorrectionImpact impact={impact} localDate={session.entry.localDate}/>{(session.error || actionError) && <p className="form-error" role="alert">{actionError || session.error}</p>}</ConfirmDialog>}
    {reopen && <ConfirmDialog title="Reopen this diary?" confirmLabel="Discard and reopen" onCancel={() => setReopen(false)} onConfirm={() => { void refresh().then(() => { sessions.delete(key); window.location.reload(); }).catch(() => { setReopen(false); setActionError('Your diary could not be reopened. Your words are still here.'); }); }}><p>Unsaved words on this page will be discarded. Copy anything you want to keep before reopening. Your last saved original stays intact.</p></ConfirmDialog>}
  </section>;
}
