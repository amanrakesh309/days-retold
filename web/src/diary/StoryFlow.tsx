import { useEffect, useRef, useState } from 'react';
import { liveQuery } from 'dexie';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { Capabilities, FantasyContext, Language, StoryRequest, StoryStyle } from '../../../contracts/api';
import { useWorkspace } from '../app/WorkspaceContext';
import { ApiRequestError, getCapabilities } from '../api/client';
import { createStory } from '../api/stories';
import { reviewedRequest } from '../domain/story/review';
import type { StorySnapshot } from '../storage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { FantasyReader } from '../book/FantasyReader';
import { MemoryReview } from '../book/MemoryReview';
import { diaryPosition, storyPath } from './story-path';
import { ReaderExperience } from '../player/reading/ReaderExperience';
import { GrowingTextarea } from '../components/GrowingTextarea';
import './story-review.css';

const namedDetailKindHelp = {
  place: 'Place means a physical location in the fantasy scene, with a fact grounded in that scene.',
  person: 'Person means a character in the fantasy scene, with a fact grounded in what they do.',
  object: 'Object means a tangible item in the fantasy scene, with a fact grounded in how it appears or is used.',
};

export function StoryFlow({ entryId }: { entryId: string }) {
  const { diary, repository, path, purpose } = useWorkspace(); const location = useLocation(); const navigate = useNavigate();
  const query = new URLSearchParams(location.search); const style: StoryStyle = query.get('style') === 'comedy' ? 'comedy' : 'fantasy';
  const view = query.get('view') === 'story' ? 'story' : 'review'; const from = query.get('from');
  const [snapshot, setSnapshot] = useState<StorySnapshot | null>(null); const [caps, setCaps] = useState<Capabilities | null>(null);
  const [excerpt, setExcerpt] = useState(''); const [language, setLanguage] = useState<Language>('en-IN');
  const [expandedExcerpt, setExpandedExcerpt] = useState(false);
  const excerptField = useRef<HTMLTextAreaElement>(null);
  const advancedOptions = useRef<HTMLDetailsElement>(null);
  const [context, setContext] = useState<FantasyContext>({ setting: '' }); const [includeAlias, setIncludeAlias] = useState(true); const [includedFacts, setIncludedFacts] = useState<string[]>([]);
  const [keepNamedDetail, setKeepNamedDetail] = useState(false); const [requiredDetailName, setRequiredDetailName] = useState(''); const [requiredDetailKind, setRequiredDetailKind] = useState<'person' | 'place' | 'object'>('place');
  const [stale, setStale] = useState(false); const [reopenKey, setReopenKey] = useState(0);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [replace, setReplace] = useState(false);
  const [memoryReview, setMemoryReview] = useState<string | null>(null);
  const operation = useRef<{ id: string; controller: AbortController } | null>(null);
  const baseline = useRef<{ sourceRevision: number; draftRevision: number; bookRevision: number } | null>(null);
  const returnScroll = useRef<number>(location.state?.returnScroll ?? diaryPosition(path('/diary', entryId)));
  const backState = { returnFocus: purpose === 'sample' ? `retelling-${style}-opener` : 'twist-opener', returnScroll: returnScroll.current };
  const busyRef = useRef(false); const initial = useRef(false); const initializedKey = useRef('');
  const base = path('/diary', entryId); const take = snapshot?.takes.find(item => item.style === style);
  function cancel() { operation.current?.controller.abort(); operation.current = null; busyRef.current = false; setBusy(false); }
  useEffect(() => {
    const reviewKey = `${diary?.diaryId}:${entryId}`;
    initial.current = initializedKey.current === reviewKey; if (!initial.current) { setSnapshot(null); baseline.current = null; setStale(false); } setCaps(null); setError(''); setMemoryReview(null); cancel();
    if (!diary) return;
    const controller = new AbortController(); let active = true;
    getCapabilities(controller.signal).then(value => { if (active) setCaps(value); }).catch(() => { if (active) setError('Service details are unavailable. Your entry is saved; no story will be sent.'); });
    const subscription = liveQuery(() => repository.getStorySnapshot(diary.diaryId, entryId, style)).subscribe({
      next(value) {
        if (!active) return;
        const previous = baseline.current;
        if (previous && (previous.sourceRevision !== value.entry.revision || previous.draftRevision !== value.entry.draftRevision || (style === 'fantasy' && previous.bookRevision !== value.diary.bookRevision))) {
          cancel(); setSnapshot(previous => previous ? { ...previous, takes: value.takes, diary: value.diary, accepted: value.accepted, chapter: value.chapter } : null); setStale(true); setError('The entry or book changed. Reopen story review to check the current words and approved details.'); return;
        }
        setSnapshot(value);
        if (!initial.current) {
          baseline.current = { sourceRevision: value.entry.revision, draftRevision: value.entry.draftRevision, bookRevision: value.diary.bookRevision };
          const existing = value.takes.find(item => item.style === from) ?? value.takes.find(item => item.style === style);
          setExcerpt(existing?.reviewedExcerpt ?? value.entry.originalText ?? ''); setLanguage(existing?.language ?? 'en-IN');
          const memory = value.memory;
          setContext({ setting: value.diary.setting ?? '', ...(memory ? { alias: memory.alias, facts: memory.facts.map(({ kind, name, fact }) => ({ kind, name, fact })), recap: memory.recap, ...(memory.thread ? { thread: memory.thread } : {}) } : {}) });
          setIncludeAlias(true); setIncludedFacts(memory?.facts.map(fact => fact.id) ?? []); setKeepNamedDetail(false); setRequiredDetailName(''); setRequiredDetailKind('place'); initial.current = true; initializedKey.current = reviewKey;
        }
      },
      error() { if (active) { cancel(); setSnapshot(null); setError('This entry or workspace changed. Return to your diary to review the current page.'); } },
    });
    return () => { active = false; controller.abort(); subscription.unsubscribe(); operation.current?.controller.abort(); operation.current = null; busyRef.current = false; };
  }, [diary?.diaryId, entryId, style, from, repository, reopenKey]);
  useEffect(()=>{
    if(view!=='review' || !location.state?.correctName) return;
    if (advancedOptions.current) advancedOptions.current.open = true;
    const frame=requestAnimationFrame(()=>document.getElementById('review-name-hint')?.focus());
    return ()=>cancelAnimationFrame(frame);
  },[view,location.state,snapshot?.entry.entryId]);
  const memory = snapshot?.memory;
  const outgoingContext: FantasyContext = { ...context };
  const withheldNames: string[] = [];
  if (memory) {
    if (!includeAlias) { delete outgoingContext.alias; withheldNames.push(memory.alias); }
    outgoingContext.facts = (context.facts ?? []).filter((_, index) => includedFacts.includes(memory.facts[index]?.id ?? ''));
    withheldNames.push(...memory.facts.filter(fact => !includedFacts.includes(fact.id)).map(fact => fact.name));
  }
  if (style === 'fantasy' && keepNamedDetail) outgoingContext.requiredDetail = { kind: requiredDetailKind, name: requiredDetailName };
  let request: StoryRequest | null = null; let reviewError = '';
  try { request = reviewedRequest(excerpt, style, language, outgoingContext, withheldNames); }
  catch (caught) { reviewError = caught instanceof ApiRequestError ? caught.message : caught instanceof Error ? caught.message : 'Review the outgoing material.'; }
  const enabled = Boolean(!stale && caps && snapshot && snapshot.guard.style === style && caps.serverProfile === snapshot.diary.profile && caps.mode !== 'restricted' && caps.story.available && caps.allowedOperations.includes('stories') && purpose !== 'sample');
  function omitMemory(update: () => void) { update(); setContext(previous => { const next = { ...previous }; delete next.recap; delete next.thread; return next; }); }
  async function generate() {
    if (busyRef.current || !request || !caps || !snapshot || !enabled) return;
    busyRef.current = true; setBusy(true); setReplace(false); setError('');
    const action = { id: crypto.randomUUID(), controller: new AbortController() }; operation.current = action;
    const guard = snapshot.guard; const payload = request; const reviewedCaps = caps;
    try {
      const current = await getCapabilities(action.controller.signal);
      if (operation.current !== action) return;
      if (current.serverProfile !== snapshot.diary.profile || current.mode !== reviewedCaps.mode || current.story.provider !== reviewedCaps.story.provider || current.story.model !== reviewedCaps.story.model || !current.allowedOperations.includes('stories') || !current.story.available) throw new Error('The processing mode changed. Reopen story review before sending anything.');
      const latest = await repository.getStorySnapshot(guard.diaryId, guard.entryId, guard.style);
      if (latest.guard.sourceRevision !== guard.sourceRevision || latest.guard.draftRevision !== guard.draftRevision || latest.guard.bookRevision !== guard.bookRevision || latest.guard.expectedTakeId !== guard.expectedTakeId) { setStale(true); throw new Error('Review changed'); }
      if (operation.current !== action || action.controller.signal.aborted) return;
      const result = await createStory(payload, reviewedCaps.mode, action.id, action.controller.signal);
      if (operation.current !== action || action.controller.signal.aborted) return;
      await repository.commitTake(guard, payload.excerpt, payload.language, result, action.controller.signal, payload.style === 'fantasy' ? payload.context : undefined);
      if (operation.current !== action) return;
      navigate(storyPath(base, 'story', style));
    } catch (caught) {
      if (operation.current !== action || action.controller.signal.aborted) return;
      setError(caught instanceof ApiRequestError ? caught.message : caught instanceof Error && caught.message.startsWith('The processing mode changed') ? caught.message : 'This retelling could not be saved. The entry or book may have changed in another tab. Your original and earlier retelling are still here.');
    } finally { if (operation.current === action) { operation.current = null; busyRef.current = false; setBusy(false); } }
  }
  if (!snapshot) return <section className="page-content story-review"><Link className="text-link" to={base}>Back to diary</Link>{error ? <p className="form-error" role="alert">{error}</p> : <p role="status">Opening story review…</p>}</section>;
  if (purpose === 'sample' && (view !== 'story' || !take)) return <section className="page-content story-review"><h1>The sample is ready to read.</h1><p>Prepared sample scenes make no provider requests.</p><Link className="text-link" to="/sample">Read the fictional sample</Link></section>;
  if (view === 'story' && take) {
    const chapter=style==='fantasy'?snapshot.chapter:null;
    const chapterAction = style === 'fantasy' && (chapter
      ? <p className="chapter-saved" role="status">Saved as chapter {chapter.number}. <Link className="text-link" to={`${path('/book')}${path('/book').includes('?')?'&':'?'}chapter=${chapter.number}`}>Open in My Book</Link></p>
      : <div className="chapter-acceptance">
        {snapshot.entry.draftText !== null && <p className="field-help">Finish or cancel the entry edit in Diary before adding this preview.</p>}
        {stale && <p className="form-error" role="alert">The entry or book changed. Reopen review before adding this preview.</p>}
        <button className="button button--midnight" disabled={stale || snapshot.entry.draftText !== null || take.baseBookRevision !== snapshot.diary.bookRevision} onClick={() => setMemoryReview(take.takeId)}>Add to my book</button>
        <p className="field-help">Review what this preview will remember, then confirm the chapter.</p>
      </div>);
    const extras=<>
      {style==='fantasy' && !chapter && take.proposal && <details className="source-entry"><summary>What this preview proposes</summary><p className="field-help">These details have not been added to your book.</p>{take.proposal.bookTitle && <p>Book title: {take.proposal.bookTitle}</p>}{take.proposal.alias && <p>Alias: {take.proposal.alias}</p>}{take.proposal.detail && <p>{take.proposal.detail.name}: {take.proposal.detail.fact}</p>}<p>{take.proposal.recap}</p>{take.proposal.thread && <p>{take.proposal.thread}</p>}</details>}
      <details className="source-entry"><summary>The reviewed excerpt</summary><blockquote>{take.reviewedExcerpt}</blockquote></details>
      <div className="story-actions"><Link className="text-link" to={storyPath(base,purpose==='sample'?'story':'review',style==='fantasy'?'comedy':'fantasy',style)}>{purpose==='sample'?(style==='fantasy'?'Read dry comedy':'Read epic fantasy'):(style==='fantasy'?'Try dry comedy':'Try epic fantasy')}</Link>{purpose!=='sample' && (!snapshot.accepted || style==='comedy') && <Link className="text-link" to={storyPath(base,'review',style)}>Review and regenerate</Link>}{purpose!=='sample' && style==='fantasy' && !chapter && <Link className="text-link" to={storyPath(base,'review',style)} state={{correctName:true}}>Correct a name</Link>}</div>
    </>;
    if(style==='fantasy') return <><FantasyReader take={take} chapterNumber={chapter?.number} backTo={base} backLabel="Back to diary" backState={backState} capabilities={caps} afterStory={chapterAction}>{extras}</FantasyReader>{memoryReview===take.takeId && <MemoryReview takeId={take.takeId} onCancel={()=>setMemoryReview(null)} onAccepted={saved=>{setMemoryReview(null);const target=path('/book');navigate(`${target}${target.includes('?')?'&':'?'}chapter=${saved.number}`);}}/>}</>;
    return <article className="story-reader comedy-reader" aria-labelledby="story-title"><div className="comedy-topbar"><Link className="text-link" to={base} state={backState}><Icon name="arrow"/>Back to diary</Link><span className="eyebrow">A STANDALONE RETELLING</span></div><div className="reader-content"><p className="eyebrow">DRY COMEDY</p><div className="chapter-ornament" aria-hidden="true"><span/><Icon name="leaf"/><span/></div><h1 id="story-title" lang={take.language==='hi-IN'?'hi':'en'}>{take.title}</h1><ReaderExperience key={take.takeId} take={take} capabilities={caps}/>{extras}</div></article>;
  }
  return <section className="page-content story-review story-review--compact"><Link className="text-link" to={base} state={backState}><Icon name="arrow"/>Back to diary</Link><h1>Retell this moment.</h1>
    <div className="story-settings-row">
      <label htmlFor="review-style">Story style<select id="review-style" value={style} disabled={busy} onChange={event => navigate(storyPath(base, 'review', event.target.value as StoryStyle, from === 'fantasy' || from === 'comedy' ? from : undefined))}><option value="fantasy">Epic fantasy</option><option value="comedy">Dry comedy</option></select></label>
      <label htmlFor="review-language">Story language<select id="review-language" value={language} disabled={busy} onChange={event => setLanguage(event.target.value as Language)}><option value="en-IN">English</option><option value="hi-IN">Hindi</option></select></label>
    </div>
    <div className="excerpt-heading"><label className="field-label" htmlFor="story-excerpt">Words to retell</label><button className="quiet-button" aria-label={expandedExcerpt ? 'Use compact words to retell' : 'Expand words to retell'} aria-expanded={expandedExcerpt} aria-controls="story-excerpt" onClick={() => { if (excerptField.current) excerptField.current.style.height = ''; setExpandedExcerpt(value => !value); }}>{expandedExcerpt ? 'Compact' : 'Expand'}</button></div>
    <p id="excerpt-help" className="field-help">Edit or shorten this copy. Your saved entry will not change.</p>
    <GrowingTextarea ref={excerptField} id="story-excerpt" className={`world-field excerpt-field${expandedExcerpt ? ' excerpt-field--expanded' : ''}`} aria-describedby="excerpt-help excerpt-length" value={excerpt} onChange={event => setExcerpt(event.target.value)} disabled={busy} rows={3}/>
    <p id="excerpt-length" className="field-help excerpt-length">{Array.from(excerpt).length} / 2,000 characters</p>
    {style === 'fantasy' && <>
    <details className="continuity-review"><summary>Story settings <span>{memory ? `${includedFacts.length} approved ${includedFacts.length === 1 ? 'detail' : 'details'} selected` : 'World only · no book history'}</span></summary><div className="review-disclosure-content"><label className="field-label" htmlFor="review-setting">World setting</label><textarea id="review-setting" className="world-field" value={context.setting} onChange={event => setContext(previous => ({ ...previous, setting: event.target.value }))} disabled={busy} rows={2}/>{memory ? <>
      <p className="field-help">Only accepted chapter details appear here. Leave any detail out for this request. Check for indirect references too.</p>
      <label className="memory-option"><input type="checkbox" checked={includeAlias} disabled={busy} onChange={event => omitMemory(() => setIncludeAlias(event.target.checked))}/>Include alias: {memory.alias}</label>
      {includeAlias && <label className="field-label memory-text">Alias<input value={context.alias ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, alias: event.target.value }))}/></label>}
      {memory.facts.map((fact, index) => <div key={fact.id}><label className="memory-option"><input type="checkbox" checked={includedFacts.includes(fact.id)} disabled={busy} onChange={event => omitMemory(() => setIncludedFacts(previous => event.target.checked ? [...previous, fact.id] : previous.filter(id => id !== fact.id)))}/>Include {fact.name}</label>{includedFacts.includes(fact.id) && <p className="review-fact">{context.facts?.[index]?.name}: {context.facts?.[index]?.fact}</p>}</div>)}
      <label className="field-label memory-text">Recap<textarea value={context.recap ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, recap: event.target.value }))} rows={2}/></label><label className="field-label memory-text">Unfinished thread<textarea value={context.thread ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, thread: event.target.value }))} rows={2}/></label>
    </> : <p className="field-help">Your book is empty. No alias, sample character or past chapter will be sent.</p>}</div></details>
    <details ref={advancedOptions} className="advanced-story-options"><summary>Advanced story options</summary><div className="review-disclosure-content"><p className="field-help">Optional requests for this fantasy take. They do not change your saved entry or approve book memory.</p><label className="field-label memory-text">Optional name correction<input id="review-name-hint" aria-describedby="review-name-help" value={context.nameHint ?? ''} disabled={busy} onChange={event => setContext(previous => { const next = { ...previous }; if (event.target.value) next.nameHint = event.target.value; else delete next.nameHint; return next; })}/></label><p id="review-name-help" className="field-help">Suggest the spelling you want the next take to use, for example “Meera”. Review it before creating the story.</p>
      <label className="memory-option"><input type="checkbox" checked={keepNamedDetail} disabled={busy} onChange={event => setKeepNamedDetail(event.target.checked)}/>Keep a named detail in this story</label>
      <p className="field-help">Ask for a person, place or object from these words, for example “Blue Door”. The returned detail still needs your approval.</p>
      {keepNamedDetail && <>
        <label className="field-label memory-text" htmlFor="review-required-detail-name">Name to keep <span aria-hidden="true">{Array.from(requiredDetailName).length} / 80</span><input id="review-required-detail-name" value={requiredDetailName} aria-describedby="review-required-detail-help review-required-detail-kind-help" disabled={busy} onChange={event => setRequiredDetailName(event.target.value)}/></label>
        <label className="field-label memory-text" htmlFor="review-required-detail-kind">Detail kind<select id="review-required-detail-kind" aria-describedby="review-required-detail-kind-help" value={requiredDetailKind} disabled={busy} onChange={event => setRequiredDetailKind(event.target.value as typeof requiredDetailKind)}><option value="person">Person</option><option value="place">Place</option><option value="object">Object</option></select></label>
        <p id="review-required-detail-help" className="field-help">Use the exact name from the reviewed excerpt or selected approved details, up to 80 characters. The model will propose a fact for you to review. If the result misses the name, your prior preview stays.</p>
        <p id="review-required-detail-kind-help" className="field-help">{namedDetailKindHelp[requiredDetailKind]} The model can miss the meaning. Review the scene and proposed fact before adding the chapter.</p>
      </>}
    </div></details>
    </>}
    {reviewError && <p className="field-help">{reviewError}</p>}{error && <p className="form-error" role="alert">{error}</p>}{stale && <button className="quiet-button" onClick={() => { initializedKey.current = ''; setReopenKey(value => value + 1); }}>Reopen story review</button>}{!enabled && !error && <p className="field-help">Story processing is unavailable in this workspace. Your saved words stay readable.</p>}
    {take && <aside className="previous-take"><p className="note-label">YOUR CURRENT RETELLING STAYS UNTIL A REPLACEMENT IS READY</p><Link className="text-link" to={storyPath(base, 'story', style)}>{take.title}</Link></aside>}
    <section className="sharing-review" aria-label="Sharing review">
      <p>{caps?.mode === 'local' ? 'Ollama on this Mac · qwen3:8b. No cloud provider or paid credits.' : caps?.mode === 'mock' ? 'Demo: fixed example, independent of your words. App server only; no cloud or paid credits.' : caps?.mode === 'sarvam' ? 'Sarvam · sarvam-105b, through this app server. Creating a story may use paid credits.' : 'Story processing is unavailable. Nothing will be sent.'}</p>
      <p>{style === 'comedy' ? 'Shares only this copy, style and language. Your world and book memory stay here.' : 'Shares this copy, style, language and selected story settings.'} Keeping the full copy shares all of it.</p>
      {style === 'fantasy' && <>
        <p className="sharing-context"><strong>World:</strong> {outgoingContext.setting}</p>
        {memory && <p className="sharing-context"><strong>Book continuity:</strong> {outgoingContext.alias ? `Alias: ${outgoingContext.alias}. ` : 'Alias omitted. '}{outgoingContext.facts?.length ? `Details: ${outgoingContext.facts.map(fact => fact.name).join(', ')}. ` : 'No approved details selected. '}{outgoingContext.recap ? 'Recap included. ' : 'Recap omitted. '}{outgoingContext.thread ? 'Unfinished thread included.' : 'Unfinished thread omitted.'}</p>}
        {(context.nameHint || keepNamedDetail) && <p className="advanced-selection"><strong>Selected requests:</strong> {context.nameHint && `Name correction: ${context.nameHint}. `}{keepNamedDetail && `Keep ${requiredDetailKind}: ${requiredDetailName || '(choose a name)'}.`}</p>}
      </>}
    </section>
    <div className="review-submit-row"><div className="setup-actions">{busy ? <><p role="status">Writing your scene…</p><button className="quiet-button" onClick={cancel}>Cancel generation</button></> : <button className="button" disabled={!request || !enabled || Boolean(snapshot.accepted && style === 'fantasy')} onClick={() => { if (take) setReplace(true); else void generate(); }}>Create story</button>}</div><details className="sharing-details"><summary>Sharing details</summary><p className="field-help">These are the exact fields for this request. Story settings let you review and omit fantasy details.</p><pre aria-label="Outgoing story fields">{JSON.stringify(request ?? { excerpt, style, language, ...(style === 'fantasy' ? { context: outgoingContext } : {}) }, null, 2)}</pre></details></div>
    {replace && <ConfirmDialog title="Replace this retelling?" confirmLabel="Replace retelling" onCancel={() => setReplace(false)} onConfirm={() => void generate()}><p>The current {style === 'fantasy' ? 'fantasy preview' : 'comedy'} stays until a complete replacement is ready. A successful replacement removes its saved translation and audio. Your original stays.</p></ConfirmDialog>}
  </section>;
}
