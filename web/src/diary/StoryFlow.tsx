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

export function StoryFlow({ entryId }: { entryId: string }) {
  const { diary, repository, path, purpose } = useWorkspace(); const location = useLocation(); const navigate = useNavigate();
  const query = new URLSearchParams(location.search); const style: StoryStyle = query.get('style') === 'comedy' ? 'comedy' : 'fantasy';
  const view = query.get('view') === 'story' ? 'story' : 'review'; const from = query.get('from');
  const [snapshot, setSnapshot] = useState<StorySnapshot | null>(null); const [caps, setCaps] = useState<Capabilities | null>(null);
  const [excerpt, setExcerpt] = useState(''); const [language, setLanguage] = useState<Language>('en-IN');
  const [context, setContext] = useState<FantasyContext>({ setting: '' }); const [includeAlias, setIncludeAlias] = useState(true); const [includedFacts, setIncludedFacts] = useState<string[]>([]);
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
          setIncludeAlias(true); setIncludedFacts(memory?.facts.map(fact => fact.id) ?? []); initial.current = true; initializedKey.current = reviewKey;
        }
      },
      error() { if (active) { cancel(); setSnapshot(null); setError('This entry or workspace changed. Return to your diary to review the current page.'); } },
    });
    return () => { active = false; controller.abort(); subscription.unsubscribe(); operation.current?.controller.abort(); operation.current = null; busyRef.current = false; };
  }, [diary?.diaryId, entryId, style, from, repository, reopenKey]);
  useEffect(()=>{
    if(view!=='review' || !location.state?.correctName) return;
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
    const extras=<>
      {style==='fantasy' && !chapter && take.proposal && <details className="source-entry"><summary>What this preview proposes</summary><p className="field-help">These details have not been added to your book.</p>{take.proposal.bookTitle && <p>Book title: {take.proposal.bookTitle}</p>}{take.proposal.alias && <p>Alias: {take.proposal.alias}</p>}{take.proposal.detail && <p>{take.proposal.detail.name}: {take.proposal.detail.fact}</p>}<p>{take.proposal.recap}</p>{take.proposal.thread && <p>{take.proposal.thread}</p>}</details>}
      <details className="source-entry"><summary>The reviewed excerpt</summary><blockquote>{take.reviewedExcerpt}</blockquote></details>
      <div className="story-actions"><Link className="text-link" to={storyPath(base,purpose==='sample'?'story':'review',style==='fantasy'?'comedy':'fantasy',style)}>{purpose==='sample'?(style==='fantasy'?'Read dry comedy':'Read epic fantasy'):(style==='fantasy'?'Try dry comedy':'Try epic fantasy')}</Link>{purpose!=='sample' && (!snapshot.accepted || style==='comedy') && <Link className="text-link" to={storyPath(base,'review',style)}>Review and regenerate</Link>}{purpose!=='sample' && style==='fantasy' && !chapter && <Link className="text-link" to={storyPath(base,'review',style)} state={{correctName:true}}>Correct a name</Link>}</div>
      {style==='fantasy' && (chapter?<p className="field-help">Saved as chapter {chapter.number}. <Link className="text-link" to={`${path('/book')}${path('/book').includes('?')?'&':'?'}chapter=${chapter.number}`}>Open in My Book</Link></p>:<div className="chapter-acceptance">{snapshot.entry.draftText!==null && <p className="field-help">Finish or cancel the entry edit in Diary before adding this preview.</p>}<p className="field-help">This preview is not part of your book yet. Review what it will remember before adding it.</p>{stale && <p className="form-error" role="alert">The entry or book changed. Reopen review before adding this preview.</p>}<button className="button button--midnight" disabled={stale || snapshot.entry.draftText!==null || take.baseBookRevision!==snapshot.diary.bookRevision} onClick={()=>setMemoryReview(take.takeId)}>Add to my book</button></div>)}
    </>;
    if(style==='fantasy') return <><FantasyReader take={take} chapterNumber={chapter?.number} backTo={base} backLabel="Back to diary" backState={backState} capabilities={caps}>{extras}</FantasyReader>{memoryReview===take.takeId && <MemoryReview takeId={take.takeId} onCancel={()=>setMemoryReview(null)} onAccepted={saved=>{setMemoryReview(null);const target=path('/book');navigate(`${target}${target.includes('?')?'&':'?'}chapter=${saved.number}`);}}/>}</>;
    return <article className="story-reader comedy-reader" aria-labelledby="story-title"><div className="comedy-topbar"><Link className="text-link" to={base} state={backState}><Icon name="arrow"/>Back to diary</Link><span className="eyebrow">A STANDALONE RETELLING</span></div><div className="reader-content"><p className="eyebrow">DRY COMEDY</p><div className="chapter-ornament" aria-hidden="true"><span/><Icon name="leaf"/><span/></div><h1 id="story-title" lang={take.language==='hi-IN'?'hi':'en'}>{take.title}</h1><ReaderExperience key={take.takeId} take={take} capabilities={caps}/>{extras}</div></article>;
  }
  return <section className="page-content story-review"><Link className="text-link" to={base} state={backState}><Icon name="arrow"/>Back to diary</Link><p className="eyebrow">YOUR ORIGINAL STAYS YOURS</p><h1>A different telling, on your terms.</h1><p className="intro">Choose the words to share. Changes here leave your saved original intact.</p>
    <fieldset disabled={busy} className="story-choice"><legend>Choose a style</legend>{(['fantasy', 'comedy'] as const).map(item => <label key={item}><input type="radio" name="style" checked={style === item} onChange={() => navigate(storyPath(base, 'review', item, from === 'fantasy' || from === 'comedy' ? from : undefined))}/>{item === 'fantasy' ? 'Epic fantasy' : 'Dry comedy'}</label>)}</fieldset>
    <fieldset disabled={busy} className="story-choice"><legend>Story language</legend>{(['en-IN', 'hi-IN'] as const).map(item => <label key={item}><input type="radio" name="language" checked={language === item} onChange={() => setLanguage(item)}/>{item === 'en-IN' ? 'English' : 'Hindi'}</label>)}</fieldset>
    <label className="field-label" htmlFor="story-excerpt">Story excerpt <span aria-hidden="true">{Array.from(excerpt).length} / 2,000</span></label><textarea id="story-excerpt" className="world-field excerpt-field" value={excerpt} onChange={event => setExcerpt(event.target.value)} disabled={busy} rows={6}/>
    {style === 'fantasy' && <div className="continuity-review"><h2>The world you’re sharing</h2><label className="field-label" htmlFor="review-setting">World setting</label><textarea id="review-setting" className="world-field" value={context.setting} onChange={event => setContext(previous => ({ ...previous, setting: event.target.value }))} disabled={busy} rows={2}/>{memory ? <>
      <p className="field-help">Only accepted chapter details appear here. Leave any detail out for this request. Check for indirect references too.</p>
      <label className="memory-option"><input type="checkbox" checked={includeAlias} disabled={busy} onChange={event => omitMemory(() => setIncludeAlias(event.target.checked))}/>Include alias: {memory.alias}</label>
      {includeAlias && <label className="field-label memory-text">Alias<input value={context.alias ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, alias: event.target.value }))}/></label>}
      {memory.facts.map((fact, index) => <div key={fact.id}><label className="memory-option"><input type="checkbox" checked={includedFacts.includes(fact.id)} disabled={busy} onChange={event => omitMemory(() => setIncludedFacts(previous => event.target.checked ? [...previous, fact.id] : previous.filter(id => id !== fact.id)))}/>Include {fact.name}</label>{includedFacts.includes(fact.id) && <p className="review-fact">{context.facts?.[index]?.name}: {context.facts?.[index]?.fact}</p>}</div>)}
      <label className="field-label memory-text">Recap<textarea value={context.recap ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, recap: event.target.value }))} rows={2}/></label><label className="field-label memory-text">Unfinished thread<textarea value={context.thread ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, thread: event.target.value }))} rows={2}/></label>
    </> : <p className="field-help">Your book is empty. No alias, sample character or past chapter will be sent.</p>}<label className="field-label memory-text">Optional name correction<input id="review-name-hint" value={context.nameHint ?? ''} disabled={busy} onChange={event => setContext(previous => { const next = { ...previous }; if (event.target.value) next.nameHint = event.target.value; else delete next.nameHint; return next; })}/></label></div>}
    <div className="outgoing-review"><h2>What leaves this browser</h2><p>{caps?.mode === 'local' ? 'Sent through this app server to Ollama on this Mac, using qwen3:8b. No cloud provider is used.' : caps?.mode === 'mock' ? 'Sent to this app server’s mock story service. It returns a fixed fictional example, independent of your words. No cloud provider is used.' : caps?.mode === 'sarvam' ? 'Sent through this app server to Sarvam, using sarvam-105b. Creating this story may use paid credits.' : 'Story processing is unavailable. Nothing will be sent.'}</p><p>{style === 'comedy' ? 'Only the excerpt, style and language are sent. Your world and book memory stay here.' : 'The excerpt, style, language and the world details shown below are sent.'} Keeping the full excerpt shares all of it.</p><details><summary>Review the exact outgoing fields</summary><pre aria-label="Outgoing story fields">{JSON.stringify(request ?? { excerpt, style, language, ...(style === 'fantasy' ? { context: outgoingContext } : {}) }, null, 2)}</pre></details></div>
    {reviewError && <p className="field-help">{reviewError}</p>}{error && <p className="form-error" role="alert">{error}</p>}{stale && <button className="quiet-button" onClick={() => { initializedKey.current = ''; setReopenKey(value => value + 1); }}>Reopen story review</button>}{!enabled && !error && <p className="field-help">Story processing is unavailable in this workspace. Your saved words stay readable.</p>}
    {take && <aside className="previous-take"><p className="note-label">YOUR CURRENT RETELLING STAYS UNTIL A REPLACEMENT IS READY</p><Link className="text-link" to={storyPath(base, 'story', style)}>{take.title}</Link></aside>}
    <div className="setup-actions">{busy ? <><p role="status">Writing your scene…</p><button className="quiet-button" onClick={cancel}>Cancel generation</button></> : <button className="button" disabled={!request || !enabled || Boolean(snapshot.accepted && style === 'fantasy')} onClick={() => { if (take) setReplace(true); else void generate(); }}>Create story</button>}</div>
    {replace && <ConfirmDialog title="Replace this retelling?" confirmLabel="Replace retelling" onCancel={() => setReplace(false)} onConfirm={() => void generate()}><p>The current {style === 'fantasy' ? 'fantasy preview' : 'comedy'} stays until a complete replacement is ready. A successful replacement removes its saved translation and audio. Your original stays.</p></ConfirmDialog>}
  </section>;
}
