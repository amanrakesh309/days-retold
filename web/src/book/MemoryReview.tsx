import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useId, useRef, useState } from 'react';
import { liveQuery } from 'dexie';
import { useWorkspace } from '../app/WorkspaceContext';
import { MemoryReviewError, StorageError, previewMemory, proposeMemory, type AcceptanceSnapshot, type Chapter, type MemoryDecision, type MemorySnapshot } from '../storage';
import { JourneyArtwork } from '../components/JourneyArtwork';
import './book.css';
import './memory-review.css';

export function MemoryReview({ takeId, onAccepted, onCancel }: { takeId: string; onAccepted(chapter: Chapter): void; onCancel(): void }) {
  const { t } = useInterfaceLanguage();
  const { diary, repository } = useWorkspace();
  const titleId = useId(); const descriptionId = useId();
  const panel = useRef<HTMLDivElement>(null); const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [snapshot, setSnapshot] = useState<AcceptanceSnapshot | null>(null);
  const [decision, setDecision] = useState<MemoryDecision | null>(null);
  const [error, setError] = useState(''); const [stale, setStale] = useState(false); const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const baseline = useRef<AcceptanceSnapshot | null>(null); const action = useRef<AbortController | null>(null); const busyRef = useRef(false);
  useEffect(() => {
    const origin = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; if (origin?.isConnected) origin.focus(); };
  }, []);
  useEffect(()=>{
    heading.current?.focus({preventScroll:true});
    if(body.current) body.current.scrollTop=0;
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
      <header className="memory-review-heading"><div><h2 id={titleId} ref={heading} tabIndex={-1}>{t("What the book will remember")}</h2>
      <p id={descriptionId}>{t("Review these details before adding this chapter.")}</p></div><JourneyArtwork kind="book" className="memory-review-art"/></header>
      <div ref={body} className="memory-review-body">
      {!snapshot || !decision ? !error && <p role="status">{t("Opening the memory review…")}</p> : snapshot.chapter ? <p role="status">{t("This story is already chapter ")}{snapshot.chapter.number}{t(". No second chapter will be added.")}</p> : <form id={`${titleId}-form`} onSubmit={event => { event.preventDefault(); void confirm(); }}>
        <fieldset disabled={busy} className="memory-review-fields"><legend className="sr-only">{t("Chapter memory choices")}</legend>
          {snapshot.memory ? <p className="established-identity">{t("Your book keeps ")}<strong>{snapshot.memory.bookTitle}</strong>{t(" and ")}{snapshot.memory.alias}.</p> : <div className="memory-identity-fields">
            <label>{t("Book title ")}<span className="field-limit" aria-hidden="true">{t("80 characters")}</span><input value={decision.bookTitle} onChange={event => change({ bookTitle: event.target.value })}/></label>
            <label>{t("Alias ")}<span className="field-limit" aria-hidden="true">{t("80 characters")}</span><input value={decision.alias} onChange={event => change({ alias: event.target.value })}/></label>
            <p className="field-help">{t("You can supply a missing name here. The story stays as written; no new generation is needed.")}</p>
          </div>}
          {Boolean(snapshot.memory?.facts.length) && <section className="current-approved-details"><h3>{t("Current approved details · ")}{snapshot.memory!.facts.length}</h3><ul>{snapshot.memory!.facts.map(fact => <li key={fact.id}><span className="memory-tag">{t("Existing")}</span><div><span className="memory-fact-name">{fact.name}</span><p>{fact.fact}</p></div></li>)}</ul></section>}
          {snapshot.take.proposal?.detail && <div className="proposed-detail"><h3><span className="memory-tag memory-tag--proposed">{t("Proposed")}</span>{snapshot.take.proposal.detail.name}</h3><p>{snapshot.take.proposal.detail.fact}</p>
            <label className="memory-option"><input type="checkbox" checked={decision.includeDetail} onChange={event => change({ includeDetail: event.target.checked, replaceFactId: null })}/>{t("Remember this detail")}</label>
            <p className="field-help">{t("Leaving it out preserves the details already approved in your book.")}</p>
            {decision.includeDetail && Boolean(snapshot.memory?.facts.length) && <label>{t("Replace an approved detail")}<select value={decision.replaceFactId ?? ''} onChange={event => change({ replaceFactId: event.target.value || null })}><option value="">{t("Keep existing details / add if there is room")}</option>{snapshot.memory!.facts.map(fact => <option key={fact.id} value={fact.id}>{fact.name}</option>)}</select></label>}
          </div>}
          <label>{t("Recap ")}<span className="field-limit" aria-hidden="true">{t("240 characters")}</span><textarea rows={2} value={decision.recap} onChange={event => change({ recap: event.target.value })}/></label>
          <label>{t("Unfinished thread ")}<span className="field-limit" aria-hidden="true">{t("160 characters · optional")}</span><textarea rows={2} value={decision.thread ?? ''} onChange={event => change({ thread: event.target.value || null })}/></label>
          {snapshot.memory?.thread && <div className="proposed-detail"><label className="memory-option"><input type="checkbox" checked={Boolean(decision.resolvePreviousThread)} onChange={event => change({ resolvePreviousThread: event.target.checked })}/>{t('Resolve previous thread')}</label><p>{snapshot.memory.thread}</p><p className="field-help">{t('Approve this only if the scene completes or answers it. The last three resolved threads are remembered so they are not reopened.')}</p></div>}
        </fieldset>
      </form>}
      {validation && <p className="field-help">{validation}</p>}
      {preview && !snapshot?.chapter && <section className="approved-memory-preview" aria-label={t("Approved memory preview")}><h3>{t("The memory you are approving")}</h3><p>{preview.recap}</p><details><summary>{t("Review complete memory")}</summary><dl><dt>{t("Book title")}</dt><dd>{preview.bookTitle}</dd><dt>{t("Alias")}</dt><dd>{preview.alias}</dd><dt>{t("Recurring details · ")}{preview.facts.length}{t(" of 3")}</dt><dd>{preview.facts.length ? <ul>{preview.facts.map(fact => <li key={fact.id}><span className="memory-fact-name">{fact.name}</span> · {fact.fact}</li>)}</ul> : t("No recurring details.")}</dd><dt>{t("Unfinished thread")}</dt><dd>{preview.thread || t("None.")}</dd>{Boolean(preview.resolvedThreads?.length) && <><dt>{t('Resolved threads')}</dt><dd><ul>{preview.resolvedThreads!.map((thread, index) => <li key={index}>{thread}</li>)}</ul></dd></>}</dl></details></section>}
      {stale && <p className="form-error" role="status">{t("The entry or approved book history changed. An older preview may need regeneration before it can become a chapter.")}</p>}
      {error && <p className="form-error" role="alert">{t(error)}</p>}
      {stale && <button type="button" className="quiet-button" disabled={busy} onClick={() => setRefresh(value => value + 1)}>{t("Refresh review")}</button>}
      </div>
      <footer className="memory-review-footer"><div className="memory-review-actions"><button type="button" className="button button--secondary" disabled={busy} onClick={onCancel}>{t("Cancel")}</button><button type="button" className="button button--midnight" disabled={busy || !snapshot || (!snapshot.chapter && (!preview || stale))} onClick={() => void confirm()}>{busy ? t("Saving chapter…") : snapshot?.chapter ? t("Open chapter") : t("Confirm chapter")}</button></div><p>{t("Saved locally. No AI request.")}</p></footer>
    </div>
  </div>;
}
