import { useEffect, useId, useRef, useState } from 'react';
import { liveQuery } from 'dexie';
import { useWorkspace } from '../app/WorkspaceContext';
import { MemoryReviewError, StorageError, previewMemory, proposeMemory, type AcceptanceSnapshot, type Chapter, type MemoryDecision, type MemorySnapshot } from '../storage';
import './book.css';

export function MemoryReview({ takeId, onAccepted, onCancel }: { takeId: string; onAccepted(chapter: Chapter): void; onCancel(): void }) {
  const { diary, repository } = useWorkspace();
  const titleId = useId(); const descriptionId = useId();
  const panel = useRef<HTMLDivElement>(null); const heading = useRef<HTMLHeadingElement>(null);
  const [snapshot, setSnapshot] = useState<AcceptanceSnapshot | null>(null);
  const [decision, setDecision] = useState<MemoryDecision | null>(null);
  const [error, setError] = useState(''); const [stale, setStale] = useState(false); const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const baseline = useRef<AcceptanceSnapshot | null>(null); const action = useRef<AbortController | null>(null); const busyRef = useRef(false);
  useEffect(() => {
    const origin = document.activeElement as HTMLElement | null;
    return () => { if (origin?.isConnected) origin.focus(); };
  }, []);
  useEffect(()=>{
    heading.current?.focus({preventScroll:true});
    if(panel.current) panel.current.scrollTop=0;
  },[refresh]);
  useEffect(() => {
    baseline.current = null; setSnapshot(null); setDecision(null); setError(''); setStale(false);
    if (!diary) return;
    let active = true;
    const subscription = liveQuery(() => repository.getAcceptanceSnapshot(diary.diaryId, takeId)).subscribe({
      next(value) {
        if (!active) return;
        const previous = baseline.current;
        if (!previous) {
          baseline.current = value; setSnapshot(value); setDecision(proposeMemory(value.take, value.memory));
        } else {
          setSnapshot(value);
          if (!value.chapter && (previous.guard.bookRevision !== value.guard.bookRevision || previous.guard.sourceRevision !== value.guard.sourceRevision || previous.guard.draftRevision !== value.guard.draftRevision || previous.guard.takeId !== value.guard.takeId)) setStale(true);
        }
        if (!value.chapter && value.take.baseBookRevision !== value.diary.bookRevision) setStale(true);
        if (!value.chapter && value.entry.draftText !== null) {
          setStale(true);setError('Finish or cancel the entry edit in Diary before adding this preview.');
        }
      },
      error() { if (active) { setError('This preview could not be opened. Your original and saved chapters have not been changed.'); setStale(true); } },
    });
    return () => { active = false; subscription.unsubscribe(); action.current?.abort(); action.current = null; busyRef.current = false; };
  }, [diary?.diaryId, takeId, repository, refresh]);
  let preview: MemorySnapshot | null = null; let validation = '';
  if (snapshot && decision) try { preview = previewMemory(snapshot.take, snapshot.memory, decision); }
  catch (caught) {
    validation = caught instanceof MemoryReviewError && caught.code === 'IDENTITY_REQUIRED' ? 'Choose a book title and alias before confirming your first chapter.'
      : caught instanceof MemoryReviewError && caught.code === 'FACT_LIMIT' ? 'Your book already remembers three details. Choose one to replace, or leave the proposed detail out.'
      : 'Review the memory fields. Use plain text within the displayed limits.';
  }
  function change(patch: Partial<MemoryDecision>) { setDecision(previous => previous ? { ...previous, ...patch } : previous); setError(''); }
  async function confirm() {
    if (busyRef.current || !snapshot) return;
    if (snapshot.chapter) { onAccepted(snapshot.chapter); return; }
    if (stale || !preview || !decision || snapshot.diary.diaryId !== diary?.diaryId) return;
    busyRef.current = true; setBusy(true); setError('');
    const request = new AbortController(); action.current = request;
    try {
      const chapter = await repository.acceptChapter(snapshot.guard, decision, request.signal);
      if (action.current === request && !request.signal.aborted) onAccepted(chapter);
    } catch (caught) {
      if (action.current !== request || request.signal.aborted) return;
      if (caught instanceof StorageError && ['CONFLICT', 'NOT_FOUND', 'WORKSPACE_CHANGED', 'CHAPTER_LOCKED'].includes(caught.code)) {
        setStale(true); setError('The entry or book changed. This chapter was not added. Refresh the review before confirming.');
      } else setError('This chapter could not be saved. Your original, preview and review fields are still here. You can retry confirmation.');
    } finally { if (action.current === request) { action.current = null; busyRef.current = false; setBusy(false); } }
  }
  return <div className="dialog-backdrop memory-backdrop" onClick={event => { if (event.currentTarget === event.target && !busy) onCancel(); }}>
    <div ref={panel} className="memory-review-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}
      onKeyDown={event => {
        if (event.key === 'Escape' && !busy) { event.preventDefault(); onCancel(); }
        if (event.key === 'Tab') {
          const controls = panel.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])');
          if (!controls?.length) return;
          const first = controls[0], last = controls[controls.length - 1];
          if (document.activeElement===heading.current) {event.preventDefault();(event.shiftKey?last:first).focus();}
          else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }}>
      <h2 id={titleId} ref={heading} tabIndex={-1}>What the book will remember</h2>
      <p id={descriptionId} className="field-help">Confirming saves this fantasy chapter and its approved memory together in this browser. It sends no provider request.</p>
      {!snapshot || !decision ? !error && <p role="status">Opening the memory review…</p> : snapshot.chapter ? <p role="status">This story is already chapter {snapshot.chapter.number}. No second chapter will be added.</p> : <form id={`${titleId}-form`} onSubmit={event => { event.preventDefault(); void confirm(); }}>
        <fieldset disabled={busy} className="memory-review-fields"><legend className="sr-only">Chapter memory choices</legend>
          {snapshot.memory ? <p className="established-identity">Your book keeps <strong>{snapshot.memory.bookTitle}</strong> and {snapshot.memory.alias}.</p> : <>
            <label>Book title <span className="field-limit" aria-hidden="true">80 characters</span><input value={decision.bookTitle} onChange={event => change({ bookTitle: event.target.value })}/></label>
            <label>Alias <span className="field-limit" aria-hidden="true">80 characters</span><input value={decision.alias} onChange={event => change({ alias: event.target.value })}/></label>
            <p className="field-help">You can supply a missing name here. The story stays as written; no new generation is needed.</p>
          </>}
          {Boolean(snapshot.memory?.facts.length) && <details className="current-approved-details"><summary>Current approved details · {snapshot.memory!.facts.length}</summary><ul>{snapshot.memory!.facts.map(fact => <li key={fact.id}><strong>{fact.name}</strong> · {fact.fact}</li>)}</ul></details>}
          {snapshot.take.proposal?.detail && <div className="proposed-detail"><h3>Proposed detail</h3><p><strong>{snapshot.take.proposal.detail.name}</strong> · {snapshot.take.proposal.detail.fact}</p>
            <label className="memory-option"><input type="checkbox" checked={decision.includeDetail} onChange={event => change({ includeDetail: event.target.checked, replaceFactId: null })}/>Remember this detail</label>
            <p className="field-help">Leaving it out preserves the details already approved in your book.</p>
            {decision.includeDetail && Boolean(snapshot.memory?.facts.length) && <label>Replace an approved detail<select value={decision.replaceFactId ?? ''} onChange={event => change({ replaceFactId: event.target.value || null })}><option value="">Keep existing details / add if there is room</option>{snapshot.memory!.facts.map(fact => <option key={fact.id} value={fact.id}>{fact.name}</option>)}</select></label>}
          </div>}
          <label>Recap <span className="field-limit" aria-hidden="true">240 characters</span><textarea rows={3} value={decision.recap} onChange={event => change({ recap: event.target.value })}/></label>
          <label>Unfinished thread <span className="field-limit" aria-hidden="true">160 characters · optional</span><textarea rows={2} value={decision.thread ?? ''} onChange={event => change({ thread: event.target.value || null })}/></label>
        </fieldset>
      </form>}
      {validation && <p className="field-help">{validation}</p>}
      {preview && !snapshot?.chapter && <section className="approved-memory-preview" aria-label="Approved memory preview"><h3>The memory you are approving</h3><dl><dt>Book title</dt><dd>{preview.bookTitle}</dd><dt>Alias</dt><dd>{preview.alias}</dd><dt>Recurring details · {preview.facts.length} of 3</dt><dd>{preview.facts.length ? <ul>{preview.facts.map(fact => <li key={fact.id}><strong>{fact.name}</strong> · {fact.fact}</li>)}</ul> : 'No recurring details.'}</dd><dt>Recap</dt><dd>{preview.recap}</dd><dt>Unfinished thread</dt><dd>{preview.thread || 'None.'}</dd></dl></section>}
      {stale && <p className="form-error" role="status">The entry or approved book history changed. An older preview may need regeneration before it can become a chapter.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {stale && <button type="button" className="quiet-button" disabled={busy} onClick={() => setRefresh(value => value + 1)}>Refresh review</button>}
      <div className="memory-review-actions"><button type="button" className="quiet-button" disabled={busy} onClick={onCancel}>Cancel</button><button type="button" className="button button--midnight" disabled={busy || !snapshot || (!snapshot.chapter && (!preview || stale))} onClick={() => void confirm()}>{busy ? 'Saving chapter…' : snapshot?.chapter ? 'Open chapter' : 'Confirm chapter'}</button></div>
    </div>
  </div>;
}
