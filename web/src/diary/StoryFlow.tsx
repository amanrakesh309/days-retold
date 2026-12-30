import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { languageNames } from '../../../contracts/languages';
import { useEffect, useRef, useState } from 'react';
import { liveQuery } from 'dexie';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { Capabilities, FantasyContext, Language, StoryRequest, StoryStyle } from '../../../contracts/api';
import { useWorkspace } from '../app/WorkspaceContext';
import { ApiRequestError, getCapabilities } from '../api/client';
import { createStory } from '../api/stories';
import { reviewedRequest } from '../domain/story/review';
import { approvedFantasyContext } from '../domain/story/context';
import type { StorySnapshot } from '../storage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { JourneyArtwork } from '../components/JourneyArtwork';
import { GuideLink } from '../app/guide-link';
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
  const { t } = useInterfaceLanguage();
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
  const originatingLink = useRef(location.state?.diaryOpener);
  const returnFocus = ['retelling-fantasy-opener', 'retelling-comedy-opener', 'book-opener'].includes(originatingLink.current)
    ? originatingLink.current : purpose === 'sample' ? `retelling-${style}-opener` : 'twist-opener';
  const backState = { returnFocus, returnScroll: returnScroll.current };
  const busyRef = useRef(false); const initial = useRef(false); const initializedKey = useRef('');
  const base = path('/diary', entryId); const take = snapshot?.takes.find(item => item.style === style);
  const openedBookReview = useRef('');
  useEffect(() => {
    const key = `${diary?.diaryId}:${entryId}`;
    if (location.state?.openBookReview && view === 'story' && style === 'fantasy' && take && snapshot && !snapshot.accepted && take.baseBookRevision === snapshot.diary.bookRevision && snapshot.entry.draftText === null && openedBookReview.current !== key) {
      openedBookReview.current = key; setMemoryReview(take.takeId);
    }
  }, [diary?.diaryId, entryId, take?.takeId, snapshot?.accepted, view, style, location.state]);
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
          setContext(approvedFantasyContext(value.diary.setting ?? '', memory, value.recentChapters, value.lastSceneEnding));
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
  const enabled = Boolean(!stale && caps && snapshot && snapshot.guard.style === style && caps.serverProfile === snapshot.diary.profile && caps.mode !== 'restricted' && caps.story.available && caps.languages.includes(language) && caps.allowedOperations.includes('stories') && purpose !== 'sample');
  function omitMemory(update: () => void) { update(); setContext(previous => { const next = { ...previous }; delete next.recap; delete next.thread; delete next.recentChapters; delete next.resolvedThreads; delete next.lastSceneEnding; return next; }); }
  async function generate() {
    if (busyRef.current || !request || !caps || !snapshot || !enabled) return;
    busyRef.current = true; setBusy(true); setReplace(false); setError('');
    const action = { id: crypto.randomUUID(), controller: new AbortController() }; operation.current = action;
    const guard = snapshot.guard; const payload = request; const reviewedCaps = caps;
    try {
      const current = await getCapabilities(action.controller.signal);
      if (operation.current !== action) return;
      if (current.serverProfile !== snapshot.diary.profile || current.mode !== reviewedCaps.mode || current.story.provider !== reviewedCaps.story.provider || current.story.model !== reviewedCaps.story.model || !current.allowedOperations.includes('stories') || !current.story.available || !current.languages.includes(payload.language)) throw new Error('The processing mode changed. Reopen story review before sending anything.');
      const latest = await repository.getStorySnapshot(guard.diaryId, guard.entryId, guard.style);
      if (latest.guard.sourceRevision !== guard.sourceRevision || latest.guard.draftRevision !== guard.draftRevision || latest.guard.bookRevision !== guard.bookRevision || latest.guard.expectedTakeId !== guard.expectedTakeId) { setStale(true); throw new Error('Review changed'); }
      if (operation.current !== action || action.controller.signal.aborted) return;
      const result = await createStory(payload, reviewedCaps.mode, action.id, action.controller.signal, reviewedCaps.story.model);
      if (operation.current !== action || action.controller.signal.aborted) return;
      await repository.commitTake(guard, payload.excerpt, payload.language, result, action.controller.signal, payload.style === 'fantasy' ? payload.context : undefined);
      if (operation.current !== action) return;
      navigate(storyPath(base, 'story', style));
    } catch (caught) {
      if (operation.current !== action || action.controller.signal.aborted) return;
      setError(caught instanceof ApiRequestError ? caught.message : caught instanceof Error && caught.message.startsWith('The processing mode changed') ? caught.message : 'This retelling could not be saved. The entry or book may have changed in another tab. Your original and earlier retelling are still here.');
    } finally { if (operation.current === action) { operation.current = null; busyRef.current = false; setBusy(false); } }
  }
  if (!snapshot) return <section className="page-content story-review"><Link className="text-link" to={base}>{t("Back to diary")}</Link>{error ? <p className="form-error" role="alert">{t(error)}</p> : <p role="status">{t("Opening story review…")}</p>}</section>;
  if (purpose === 'sample' && (view !== 'story' || !take)) return <section className="page-content story-review"><h1>{t("The sample is ready to read.")}</h1><p>{t("Prepared sample scenes make no provider requests.")}</p><Link className="text-link" to="/sample">{t("Read the fictional sample")}</Link></section>;
  if (view === 'story' && take) {
    const chapter=style==='fantasy'?snapshot.chapter:null;
    const chapterAction = style === 'fantasy' && (chapter
      ? <p className="chapter-saved" role="status">{t("Saved as chapter ")}{chapter.number}. <Link className="text-link" to={`${path('/book')}${path('/book').includes('?')?'&':'?'}chapter=${chapter.number}`}>{t("Open in My Book")}</Link></p>
      : <div className="chapter-acceptance">
        {snapshot.entry.draftText !== null && <p className="field-help">{t("Finish or cancel the entry edit in Diary before adding this preview.")}</p>}
        {stale && <p className="form-error" role="alert">{t("The entry or book changed. Reopen review before adding this preview.")}</p>}
        {take.baseBookRevision !== snapshot.diary.bookRevision && <div className="book-preview-update"><p className="field-help">{t("Your book has changed since this preview. Review and update the retelling with the current continuity before adding it.")}</p><Link className="button button--secondary" to={storyPath(base, 'review', 'fantasy')}>{t("Update book preview")}</Link></div>}
        <button className="button button--midnight" disabled={stale || snapshot.entry.draftText !== null || take.baseBookRevision !== snapshot.diary.bookRevision} onClick={() => setMemoryReview(take.takeId)}>{t("Add to my book")}</button>
        <p className="field-help">{t("Review what this preview will remember, then confirm the chapter.")}</p>
      </div>);
    const extras=<>
      {style==='fantasy' && !chapter && take.proposal && <details className="source-entry"><summary>{t("What this preview proposes")}</summary><p className="field-help">{t("These details have not been added to your book.")}</p>{take.proposal.bookTitle && <p>{t("Book title: ")}{take.proposal.bookTitle}</p>}{take.proposal.alias && <p>{t("Alias: ")}{take.proposal.alias}</p>}{take.proposal.detail && <p>{take.proposal.detail.name}: {take.proposal.detail.fact}</p>}<p>{take.proposal.recap}</p>{take.proposal.thread && <p>{take.proposal.thread}</p>}</details>}
      <details className="source-entry"><summary>{t("The reviewed excerpt")}</summary><blockquote>{take.reviewedExcerpt}</blockquote></details>
      <div className="story-actions"><Link className="text-link" to={storyPath(base,purpose==='sample'?'story':'review',style==='fantasy'?'comedy':'fantasy',style)}>{purpose==='sample'?(style==='fantasy'?t("Read dry comedy"):t("Read epic fantasy")):(style==='fantasy'?t("Try dry comedy"):t("Try epic fantasy"))}</Link>{purpose!=='sample' && (!snapshot.accepted || style==='comedy') && <Link className="text-link" to={storyPath(base,'review',style)}>{t("Review and regenerate")}</Link>}{purpose!=='sample' && style==='fantasy' && !chapter && <Link className="text-link" to={storyPath(base,'review',style)} state={{correctName:true}}>{t("Correct a name")}</Link>}</div>
    </>;
    if(style==='fantasy') return <><FantasyReader take={take} chapterNumber={chapter?.number} memory={chapter?.memory} backTo={base} backLabel={t("Back to diary")} backState={backState} capabilities={caps} afterStory={chapterAction}>{extras}</FantasyReader>{memoryReview===take.takeId && <MemoryReview takeId={take.takeId} onCancel={()=>setMemoryReview(null)} onAccepted={saved=>{setMemoryReview(null);const target=path('/book');navigate(`${target}${target.includes('?')?'&':'?'}chapter=${saved.number}`);}}/>}</>;
    return <article className="story-reader comedy-reader" aria-labelledby="story-title"><div className="comedy-topbar"><Link className="text-link" to={base} state={backState}><Icon name="arrow"/>{t("Back to diary")}</Link><span className="eyebrow">{t("A STANDALONE RETELLING")}</span></div><div className="reader-content"><p className="eyebrow">{t("DRY COMEDY")}</p><div className="chapter-ornament" aria-hidden="true"><span/><Icon name="leaf"/><span/></div><ReaderExperience titleId="story-title" key={take.takeId} take={take} capabilities={caps}/>{extras}</div></article>;
  }
  return <section className="page-content story-review story-review--compact">
    <header className="review-heading"><Link className="text-link" to={base} state={backState}><Icon name="arrow"/>{t("Back to diary")}</Link><div className="review-title-row"><h1>{t("A different telling, on your terms.")}</h1><JourneyArtwork kind={style === 'fantasy' ? 'door' : 'kites'} className="review-art"/></div></header>
    <div className="story-review-layout"><div className="review-fields">
    <div className="excerpt-heading"><label className="field-label" htmlFor="story-excerpt">{t("Words to retell")}</label><button className="quiet-button" aria-label={expandedExcerpt ? t("Use compact words to retell") : t("Expand words to retell")} aria-expanded={expandedExcerpt} aria-controls="story-excerpt" onClick={() => { if (excerptField.current) excerptField.current.style.height = ''; setExpandedExcerpt(value => !value); }}>{expandedExcerpt ? t("Compact") : t("Expand")}</button></div>
    <p id="excerpt-help" className="field-help">{t("Edit or shorten this copy. Your saved entry will not change.")}</p>
    <GrowingTextarea ref={excerptField} id="story-excerpt" className={`world-field excerpt-field${expandedExcerpt ? ' excerpt-field--expanded' : ''}`} aria-describedby="excerpt-help excerpt-length" value={excerpt} onChange={event => setExcerpt(event.target.value)} disabled={busy} rows={3}/>
    <p id="excerpt-length" className="field-help excerpt-length">{Array.from(excerpt).length}{t(" / 2,000 characters")}</p>
    <div className="story-settings-row">
      <fieldset key={style} className="story-choice"><legend>{t("Story style")}</legend>
        <label><input id="review-style-fantasy" type="radio" name="story-style" value="fantasy" defaultChecked={style === 'fantasy'} disabled={busy} onChange={() => navigate(storyPath(base, 'review', 'fantasy', from === 'fantasy' || from === 'comedy' ? from : undefined), { state: { ...location.state, returnFocus: 'review-style-fantasy' } })}/>{t("Epic fantasy")}</label>
        <label><input id="review-style-comedy" type="radio" name="story-style" value="comedy" defaultChecked={style === 'comedy'} disabled={busy} onChange={() => navigate(storyPath(base, 'review', 'comedy', from === 'fantasy' || from === 'comedy' ? from : undefined), { state: { ...location.state, returnFocus: 'review-style-comedy' } })}/>{t("Dry comedy")}</label>
      </fieldset>
      {(caps?.languages.length ?? 0) > 2 ? <label className="preference-field story-language-choice">{t("Story language")}<select value={language} disabled={busy} onChange={event => setLanguage(event.target.value as Language)}>{caps!.languages.map(value => <option key={value} value={value}>{t(languageNames[value])}</option>)}</select></label> : <fieldset className="story-choice"><legend>{t("Story language")}</legend>
        <label><input id="review-language-english" type="radio" name="story-language" value="en-IN" checked={language === 'en-IN'} disabled={busy} onChange={() => setLanguage('en-IN')}/>{t("English")}</label>
        <label><input id="review-language-hindi" type="radio" name="story-language" value="hi-IN" checked={language === 'hi-IN'} disabled={busy} onChange={() => setLanguage('hi-IN')}/>{t("Hindi")}</label>
      </fieldset>}
    </div>
    {style === 'fantasy' && <>
    <details className="continuity-review"><summary>{t("Story settings ")}<span>{memory ? t(includedFacts.length === 1 ? '{count} approved detail selected' : '{count} approved details selected', { count: includedFacts.length }) : t("World only · no book history")}</span></summary><div className="review-disclosure-content"><label className="field-label" htmlFor="review-setting">{t("World setting")}</label><textarea id="review-setting" className="world-field" value={context.setting} onChange={event => setContext(previous => ({ ...previous, setting: event.target.value }))} disabled={busy} rows={2}/>{memory ? <>
      <p className="field-help">{t("Only accepted chapter details appear here. Leave any detail out for this request. Check for indirect references too.")}</p>
      <label className="memory-option"><input type="checkbox" checked={includeAlias} disabled={busy} onChange={event => omitMemory(() => setIncludeAlias(event.target.checked))}/>{t("Include alias: ")}{memory.alias}</label>
      {includeAlias && <label className="field-label memory-text">{t("Alias")}<input value={context.alias ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, alias: event.target.value }))}/></label>}
      {memory.facts.map((fact, index) => <div key={fact.id}><label className="memory-option"><input type="checkbox" checked={includedFacts.includes(fact.id)} disabled={busy} onChange={event => omitMemory(() => setIncludedFacts(previous => event.target.checked ? [...previous, fact.id] : previous.filter(id => id !== fact.id)))}/>{t("Include ")}{fact.name}</label>{includedFacts.includes(fact.id) && <p className="review-fact">{context.facts?.[index]?.name}: {context.facts?.[index]?.fact}</p>}</div>)}
      <label className="field-label memory-text">{t("Recap")}<textarea value={context.recap ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, recap: event.target.value }))} rows={2}/></label><label className="field-label memory-text">{t("Unfinished thread")}<textarea value={context.thread ?? ''} disabled={busy} onChange={event => setContext(previous => ({ ...previous, thread: event.target.value }))} rows={2}/></label>
      <p className="field-help">{t('The recap keeps the current story state: completed choices, the next goal and changed objects. It is not the whole book.')}</p>
      {context.lastSceneEnding && <section className="review-fact"><h3>{t('Last accepted scene ending')}</h3><p className="field-help">{t('This exact excerpt helps preserve the current scene state.')}</p><p>{context.lastSceneEnding}</p><button type="button" className="quiet-button" disabled={busy} onClick={() => setContext(previous => { const next = { ...previous }; delete next.lastSceneEnding; return next; })}>{t('Leave scene ending out')}</button></section>}
      {Boolean(context.recentChapters?.length) && <section className="review-fact"><h3>{t('Recent accepted openings')}</h3><p className="field-help">{t('Up to three title and opening excerpts help the next scene begin differently.')}</p><ul>{context.recentChapters!.map((chapter, index) => <li key={index}><strong>{chapter.title}</strong><p>{chapter.opening}</p></li>)}</ul><button type="button" className="quiet-button" disabled={busy} onClick={() => setContext(previous => { const next = { ...previous }; delete next.recentChapters; return next; })}>{t('Leave recent openings out')}</button></section>}
      {Boolean(context.resolvedThreads?.length) && <section className="review-fact"><h3>{t('Resolved threads')}</h3><ul>{context.resolvedThreads!.map((thread, index) => <li key={index}>{thread}</li>)}</ul><button type="button" className="quiet-button" disabled={busy} onClick={() => setContext(previous => { const next = { ...previous }; delete next.resolvedThreads; return next; })}>{t('Leave resolved threads out')}</button></section>}
    </> : <p className="field-help">{t("Your book is empty. No alias, sample character or past chapter will be sent.")}</p>}</div></details>
    <details ref={advancedOptions} className="advanced-story-options"><summary>{t("Advanced story options")}</summary><div className="review-disclosure-content"><p className="field-help">{t("Optional requests for this fantasy take. They do not change your saved entry or approve book memory.")}</p><label className="field-label memory-text">{t("Optional name correction")}<input id="review-name-hint" aria-describedby="review-name-help" value={context.nameHint ?? ''} disabled={busy} onChange={event => setContext(previous => { const next = { ...previous }; if (event.target.value) next.nameHint = event.target.value; else delete next.nameHint; return next; })}/></label><p id="review-name-help" className="field-help">{t("Suggest the spelling you want the next take to use, for example “Meera”. Review it before creating the story.")}</p>
      <label className="memory-option"><input type="checkbox" checked={keepNamedDetail} disabled={busy} onChange={event => setKeepNamedDetail(event.target.checked)}/>{t("Keep a named detail in this story")}</label>
      <p className="field-help">{t("Ask for a person, place or object from these words, for example “Blue Door”. The returned detail still needs your approval.")}</p>
      {keepNamedDetail && <>
        <label className="field-label memory-text" htmlFor="review-required-detail-name">{t("Name to keep ")}<span aria-hidden="true">{Array.from(requiredDetailName).length} / 80</span><input id="review-required-detail-name" value={requiredDetailName} aria-describedby="review-required-detail-help review-required-detail-kind-help" disabled={busy} onChange={event => setRequiredDetailName(event.target.value)}/></label>
        <label className="field-label memory-text" htmlFor="review-required-detail-kind">{t("Detail kind")}<select id="review-required-detail-kind" aria-describedby="review-required-detail-kind-help" value={requiredDetailKind} disabled={busy} onChange={event => setRequiredDetailKind(event.target.value as typeof requiredDetailKind)}><option value="person">{t("Person")}</option><option value="place">{t("Place")}</option><option value="object">{t("Object")}</option></select></label>
        <p id="review-required-detail-help" className="field-help">{t("Use the exact name from the reviewed excerpt or selected approved details, up to 80 characters. The model will propose a fact for you to review. If the result misses the name, your prior preview stays.")}</p>
        <p id="review-required-detail-kind-help" className="field-help">{t(namedDetailKindHelp[requiredDetailKind])}{t(" The model can miss the meaning. Review the scene and proposed fact before adding the chapter.")}</p>
      </>}
    </div></details>
    </>}
    {reviewError && <p className="field-help">{reviewError}</p>}{error && <p className="form-error" role="alert">{t(error)}</p>}{stale && <button className="quiet-button" onClick={() => { initializedKey.current = ''; setReopenKey(value => value + 1); }}>{t("Reopen story review")}</button>}{!enabled && !error && <p className="field-help">{t("Story processing is unavailable in this workspace. Your saved words stay readable.")}</p>}
    {take && <aside className="previous-take"><p className="note-label">{t("YOUR CURRENT RETELLING STAYS UNTIL A REPLACEMENT IS READY")}</p><Link className="text-link" to={storyPath(base, 'story', style)}>{take.title}</Link></aside>}
    </div><aside className="review-sidebar">
    <section className="sharing-review" aria-label={t("Sharing review")}><h2>{t("What leaves this browser")}</h2>
      <p>{caps?.mode === 'local' ? t("Processed on this Mac. No cloud provider or paid credits.") : caps?.mode === 'mock' ? t("Fictional example, independent of your words. App server only; no cloud or paid credits.") : caps?.mode === 'sarvam' ? t("Sarvam, through this app server. Creating a story may use paid credits.") : t("Story processing is unavailable. Nothing will be sent.")}</p>
      <p>{style === 'comedy' ? t("Sends these words, style and language. Your world and book memory stay here.") : t("Sends these words, style, language and the story settings you select.")}</p>
      {style === 'fantasy' && <details className="sharing-context-details"><summary>{t("Selected story settings")}</summary>
        <p className="sharing-context"><strong>{t("World:")}</strong> {outgoingContext.setting}</p>
        {memory && <p className="sharing-context"><strong>{t("Book continuity:")}</strong> {outgoingContext.alias ? `Alias: ${outgoingContext.alias}. ` : t("Alias omitted. ")}{outgoingContext.facts?.length ? `Details: ${outgoingContext.facts.map(fact => fact.name).join(', ')}. ` : t("No approved details selected. ")}{outgoingContext.recap ? t("Recap included. ") : t("Recap omitted. ")}{outgoingContext.thread ? t("Unfinished thread included.") : t("Unfinished thread omitted.")}</p>}
        {(context.nameHint || keepNamedDetail) && <p className="advanced-selection"><strong>{t("Selected requests:")}</strong> {context.nameHint && `Name correction: ${context.nameHint}. `}{keepNamedDetail && `Keep ${requiredDetailKind}: ${requiredDetailName || '(choose a name)'}.`}</p>}
      </details>}
    </section>
    <div className="review-submit-row"><div className="setup-actions">{busy ? <><p role="status">{t("Writing your scene…")}</p><button className="quiet-button" onClick={cancel}>{t("Cancel generation")}</button></> : <button className="button" disabled={!request || !enabled || Boolean(snapshot.accepted && style === 'fantasy')} onClick={() => { if (take) setReplace(true); else void generate(); }}>{t("Create story")}</button>}</div><details className="sharing-details"><summary>{t("Sharing details")}</summary><p className="field-help">{t("These are the exact fields for this request. Story settings let you review and omit fantasy details.")}</p><pre aria-label={t("Outgoing story fields")}>{JSON.stringify(request ?? { excerpt, style, language, ...(style === 'fantasy' ? { context: outgoingContext } : {}) }, null, 2)}</pre></details></div>
    <p className="review-preservation">{t("Your saved original stays intact.")}</p><GuideLink section="stories">{t("How story creation works")}</GuideLink></aside></div>
    {replace && <ConfirmDialog title={t("Replace this retelling?")} confirmLabel={t("Replace retelling")} onCancel={() => setReplace(false)} onConfirm={() => void generate()}><p>{t("The current ")}{style === 'fantasy' ? t("fantasy preview") : t("comedy")}{t(" stays until a complete replacement is ready. A successful replacement removes its saved translation and audio. Your original stays.")}</p></ConfirmDialog>}
  </section>;
}
