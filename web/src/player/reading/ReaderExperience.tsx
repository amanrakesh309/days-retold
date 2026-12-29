import { useInterfaceLanguage } from '../../app/InterfaceLanguage';
import { htmlLanguage, languageNames } from '../../../../contracts/languages';
import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { GuideLink } from '../../app/guide-link';
import { liveQuery } from 'dexie';
import type { Capabilities, Delivery, Language } from '../../../../contracts/api';
import { useWorkspace } from '../../app/WorkspaceContext';
import { ApiRequestError, getCapabilities } from '../../api/client';
import { translateScene } from '../../api/translations';
import { requestNarration } from '../../api/narrations';
import { audioCacheKey, type AudioClip, type Take, type TakeGuard, type TakeSnapshot } from '../../storage';
import { planNarration, validateCues } from '../../domain/narration/planner';
import { Icon } from '../../components/Icon';
import { PlaybackController, type PlaybackSelection } from './controller';
import { browserMedia, withPlaybackLock } from './browser-media';
import { validateAudioBlob } from './audio';
import { hasSamplePlan, loadSamplePart, sampleVoices } from './sample-audio';
import { TranslationEditor } from './TranslationEditor';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import sample from '../../../../fixtures/public-sample.json';
import './reading.css';
import './reader-polish.css';

interface GuardedSelection extends PlaybackSelection { guard: TakeGuard }
interface VoiceChoice { key: string; id: string; label: string; provider: string; model: string; format: string; saved: boolean }
const matchingGuard = (left: TakeGuard, right: TakeGuard) => left.diaryId === right.diaryId && left.takeId === right.takeId && left.sourceRevision === right.sourceRevision && left.draftRevision === right.draftRevision && left.translationRevision === right.translationRevision;
function narrationAvailable(caps: Capabilities | null): boolean {
  return Boolean(caps?.allowedOperations.includes('narrations') && (caps.mode === 'sarvam' ? caps.narration.provider === 'sarvam' && caps.narration.paidAvailable : ['mock', 'local'].includes(caps.mode) && caps.narration.provider === 'fixture' && caps.narration.fixtureAvailable));
}
export function UnavailableNarration() {
  const { t } = useInterfaceLanguage();
  return <section className="reading-audio reading-audio--unavailable" aria-label={t("Narration")}><details><summary><Icon name="sound"/>{t("Audio unavailable ")}<span aria-hidden="true">⌄</span></summary><p className="field-help">{t("No approved recording matches this passage. You can keep reading.")}</p></details></section>;
}

export function ReaderExperience({ take, capabilities, afterStory, titleId }: { take: Take; capabilities: Capabilities | null; afterStory?: ReactNode; titleId?: string }) {
  const { t } = useInterfaceLanguage();
  const { diary, repository, purpose } = useWorkspace();
  const [snapshot, setSnapshot] = useState<TakeSnapshot | null>(null); const [translated, setTranslated] = useState(false);
  const [targetLanguage, setTargetLanguage] = useState<Language>(take.translation?.language ?? (take.language === 'en-IN' ? 'hi-IN' : 'en-IN'));
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [translationBlocked, setTranslationBlocked] = useState(false);
  const [refreshTranslation, setRefreshTranslation] = useState(false);
  const [editing, setEditing] = useState<Parameters<typeof TranslationEditor>[0]['initial'] | null>(null);
  const [localNotice, setLocalNotice] = useState(''); const editButton = useRef<HTMLButtonElement>(null); const returnEditFocus = useRef(false);
  useEffect(() => { if (!editing && returnEditFocus.current) { returnEditFocus.current = false; editButton.current?.focus(); } }, [editing]);
  const translationAction = useRef<AbortController | null>(null); const translationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = snapshot?.take ?? take; const alternate = targetLanguage;
  const translationLanguages = capabilities?.languageSupport?.translations ?? capabilities?.languages ?? ['en-IN', 'hi-IN'] as Language[];
  const translationSupported = translationLanguages.includes(current.language) && translationLanguages.includes(alternate);
  const displayedTranslation = translated ? current.translation : null;
  const text = displayedTranslation?.text ?? current.scene; const language = displayedTranslation?.language ?? current.language;
  const pairedSample = current.model === 'prepared-sample-v1' && displayedTranslation?.language === 'hi-IN'
    ? sample.chapters.find(row => row.scene === current.scene && row.hindi === displayedTranslation.text || row.comedy === current.scene && row.comedyHindi === displayedTranslation.text) : undefined;
  const translatedTitle = displayedTranslation?.title ?? (pairedSample ? current.style === 'comedy' ? pairedSample.comedyHindiTitle : pairedSample.hindiTitle : undefined);
  const nameCandidates = [current.reviewedContext?.alias, current.reviewedContext?.nameHint, current.reviewedContext?.requiredDetail?.name,
    ...(current.reviewedContext?.facts?.map(fact => fact.name) ?? []), current.proposal?.alias, current.proposal?.detail?.name];
  const preserveNames = [...new Set(nameCandidates.filter((name): name is string => Boolean(name && (current.scene.includes(name) || current.title.includes(name)))))];
  function cancelTranslation() { if (translationAction.current && capabilities?.mode === 'sarvam') setTranslationBlocked(true); translationAction.current?.abort(); translationAction.current = null; if (translationTimer.current) clearTimeout(translationTimer.current); translationTimer.current = null; setBusy(false); }
  useEffect(() => {
    if (!diary) return;
    let active = true; setSnapshot(null); setTranslated(false); setError(''); setTranslationBlocked(false); setEditing(null); setLocalNotice('');
    const subscription = liveQuery(() => repository.getTakeSnapshot(diary.diaryId, take.takeId)).subscribe({
      next(value) { if (active) setSnapshot(value); },
      error() { if (active) { cancelTranslation(); setSnapshot(null); setError('This story changed. Return to your diary to open the current version.'); } },
    });
    return () => { active = false; translationAction.current?.abort(); translationAction.current = null; if (translationTimer.current) clearTimeout(translationTimer.current); translationTimer.current = null; subscription.unsubscribe(); };
  }, [diary?.diaryId, take.takeId, repository]);
  async function translate(replace = false) {
    if (busy || !snapshot || !diary) return;
    if (!replace && current.translation?.language === alternate) { setTranslated(true); setError(''); return; }
    if (translationBlocked || purpose === 'sample' || !translationSupported || !capabilities?.allowedOperations.includes('translations')) return;
    if (!replace && current.translation && current.translation.language !== alternate) { setRefreshTranslation(true); return; }
    const action = new AbortController(); translationAction.current = action; setBusy(true); setError(''); const guard = snapshot.guard;
    const timer = setTimeout(() => { if (translationAction.current === action) { if (capabilities.mode === 'sarvam') setTranslationBlocked(true); action.abort(); translationAction.current = null; setBusy(false); setError('The translation took too long. Your original story is still here.'); } }, 40_000); translationTimer.current = timer;
    try {
      const fresh = await getCapabilities(action.signal);
      if (fresh.mode !== capabilities.mode || fresh.serverProfile !== diary.profile || !fresh.allowedOperations.includes('translations') || fresh.mode === 'restricted' || !(fresh.languageSupport?.translations ?? fresh.languages).includes(alternate) || !(fresh.languageSupport?.translations ?? fresh.languages).includes(current.language)) throw new Error('Mode changed');
      const latest = await repository.getTakeSnapshot(guard.diaryId, guard.takeId);
      if (!matchingGuard(guard, latest.guard) || action.signal.aborted) throw new Error('Story changed');
      const response = await translateScene({ title: current.title, text: current.scene, preserveNames, sourceLanguage: current.language, targetLanguage: alternate }, fresh.mode, crypto.randomUUID(), action.signal);
      if (translationAction.current !== action || action.signal.aborted) return;
      const updated = await repository.saveTranslation(guard, { title: response.title, text: response.text, language: alternate, provider: response.provider, model: response.model,
        ...(current.translation ? { previousText: current.translation.text, previousLanguage: current.translation.language, ...(current.translation.title ? { previousTitle: current.translation.title } : {}) } : {}) }, action.signal);
      if (translationAction.current !== action || action.signal.aborted) return;
      setSnapshot(previous => previous ? { ...previous, take: updated, guard: { ...previous.guard, translationRevision: updated.translationRevision ?? previous.guard.translationRevision + 1 } } : previous); setTranslated(true);
    } catch (caught) {
      if (translationAction.current === action && !action.signal.aborted) {
        if (capabilities.mode === 'sarvam') setTranslationBlocked(true);
        setError(caught instanceof ApiRequestError ? caught.message : 'The story or processing mode changed. Your original story is still here. Reopen it before trying again.');
      }
    } finally { clearTimeout(timer); if (translationTimer.current === timer) translationTimer.current = null; if (translationAction.current === action) { translationAction.current = null; setBusy(false); } }
  }
  const sourceLabel = displayedTranslation
    ? displayedTranslation.provider === 'fixture' ? 'Example translation' : 'About this translation'
    : current.model === 'prepared-sample-v1' ? 'Sample · saved scene' : current.provider === 'fixture' ? 'Fictional example' : 'About this story';
  return <>
    <h1 id={titleId} lang={htmlLanguage(translatedTitle ? language : current.language)}>{translatedTitle ?? current.title}</h1>
    <p className="story-prose" lang={htmlLanguage(language)}>{text}</p>
    {afterStory}
    <details className="story-source" aria-label={t("Story source")}><summary><span>{t(sourceLabel)}{displayedTranslation?.editedLocally && t(" · edited locally")}</span><span aria-hidden="true">⌄</span></summary><p className="generation-source">{displayedTranslation ? displayedTranslation.provider === 'fixture' ? t("Fictional translation example · paired with this scene.") : displayedTranslation.provider === 'sarvam' ? t("Translated with Sarvam.") : t("Saved translation.") : current.model === 'prepared-sample-v1' ? t("Prepared fictional sample · no generation request.") : current.provider === 'fixture' ? t("Fictional example, independent of your words.") : current.provider === 'sarvam' ? t("Generated with Sarvam.") : current.provider === 'ollama' ? t("Created on this Mac.") : t("Saved story.")}{displayedTranslation?.editedLocally && t(" Edited locally.")}{t(" Saved in this browser.")}</p><GuideLink section="stories">{t("How stories and translations work")}</GuideLink></details>
    {snapshot && diary ? <NarrationPlayer snapshot={snapshot} text={text} language={language} translated={Boolean(displayedTranslation)} capabilities={capabilities}/> : <UnavailableNarration/>}
    <section className="reading-translation" aria-label={t("Story language")}>
      {editing ? <TranslationEditor initial={editing} onCancel={() => { returnEditFocus.current = true; setEditing(null); }} onSaved={updated => { setSnapshot(previous => previous ? { ...previous, take: updated, guard: { ...previous.guard, translationRevision: updated.translationRevision ?? previous.guard.translationRevision + 1 } } : previous); setTranslated(true); returnEditFocus.current = true; setEditing(null); setLocalNotice('Translation changes saved in this browser. No credits used.'); }}/> : <>
      {translationLanguages.length > 2 && <label className="preference-field">{t("Translation language")}<select value={alternate} disabled={busy} onChange={event => { setTargetLanguage(event.target.value as Language); setTranslated(false); setError(''); }}>{translationLanguages.filter(value => value !== current.language).map(value => <option key={value} value={value}>{t(languageNames[value])}</option>)}</select></label>}
      {translated ? <button className="quiet-button" onClick={() => { cancelTranslation(); setTranslated(false); setError(''); }}>{t("Show original story")}</button> : <button className="quiet-button" disabled={busy || !snapshot || (!current.translation && (translationBlocked || !translationSupported || purpose === 'sample' || !capabilities?.allowedOperations.includes('translations')))} onClick={() => void translate()}>{t("Read in ")}{t(languageNames[alternate])}</button>}
      {!translated && <p className="field-help">{current.translation ? t("The saved translation opens locally.") : purpose === 'sample' ? t("No saved translation matches this sample passage.") : translationBlocked ? t("Translation is paused for review. Your saved story remains readable.") : capabilities?.serverProfile === 'sarvam' || diary?.profile === 'sarvam' ? capabilities?.allowedOperations.includes('translations') ? t("This story’s title, scene, names within them and language pair are sent through the app server to Sarvam. Translation may use paid credits.") : t("Translation is unavailable in this session. Your saved story remains readable.") : t("The title, scene and names are sent to the app server. This session uses paired fictional translation examples.")}</p>}
      {busy && <div className="reading-actions"><p role="status">{t("Preparing a translation…")}</p><button className="quiet-button" onClick={cancelTranslation}>{t("Cancel translation")}</button></div>}
      {error && <p className="form-error" role="alert">{t(error)}</p>}
      {current.translation && snapshot && purpose !== 'sample' && <><button ref={editButton} className="quiet-button" disabled={busy} onClick={() => { setLocalNotice(''); setEditing({ guard: { ...snapshot.guard }, source: current.scene, sourceTitle: current.title, sourceLanguage: htmlLanguage(current.language), translation: { ...current.translation! } }); }}>{t("Edit saved translation")}</button>
        {capabilities?.allowedOperations.includes('translations') && <button className="quiet-button" disabled={busy || translationBlocked} onClick={() => setRefreshTranslation(true)}>{t("Translate title and story again")}</button>}</>}
      {preserveNames.length > 0 && !current.translation && <p className="field-help">{t("Names kept exactly: ")}{preserveNames.join(' · ')}.</p>}
      {refreshTranslation && <ConfirmDialog title={t("Replace saved translation?")} confirmLabel={t("Replace translation")} onCancel={() => setRefreshTranslation(false)} onConfirm={() => { setRefreshTranslation(false); void translate(true); }}><p>{t("Translate the title and scene into ")}{t(languageNames[alternate])}{t(", preserving the names within them. This sends them through the app server and may use paid credits. Your saved version stays available until the new translation is ready, then remains available for reference.")}</p>{preserveNames.length > 0 && <p>{t("Names kept exactly: ")}{preserveNames.join(' · ')}.</p>}</ConfirmDialog>}
      {localNotice && <p role="status">{t(localNotice)}</p>}
      </>}
    </section>
  </>;
}

function NarrationPlayer({ snapshot, text, language, translated, capabilities }: { snapshot: TakeSnapshot; text: string; language: Language; translated: boolean; capabilities: Capabilities | null }) {
  const { t } = useInterfaceLanguage();
  const { repository } = useWorkspace(); const [cached, setCached] = useState<AudioClip[]>([]); const [choiceKey, setChoiceKey] = useState('');
  const [accessNotice, setAccessNotice] = useState('');
  const [delivery, setDelivery] = useState<Delivery>('plain'); const [cachedComplete, setCachedComplete] = useState(false); const [choose, setChoose] = useState(false);
  const preferenceScope = useRef('');
  const narratorButton = useRef<HTMLButtonElement>(null); const sheet = useRef<HTMLDivElement>(null); const rememberedDelivery = useRef(new Map<string, Delivery>());
  const refs = useRef({ snapshot, capabilities, accessNotice }); refs.current = { snapshot, capabilities, accessNotice };
  const selectedRef = useRef<GuardedSelection | null>(null); const [, render] = useReducer(value => value + 1, 0);
  const controller = useMemo(() => {
    const media = browserMedia();
    return new PlaybackController({
      key: audioCacheKey,
      async load(identity) { const clip = await repository.getCachedAudio(identity.diaryId, audioCacheKey(identity)); if (!clip) return undefined; try { await validateAudioBlob(clip.blob, identity.format); return clip; } catch { return undefined; } },
      async save(selection, clip, signal) { const guard = (selection as GuardedSelection).guard; if (!guard) throw new Error('Story changed'); await repository.saveAudio(guard, clip, signal); },
      canRequest(selection) {
        if (refs.current.snapshot.diary.purpose === 'sample') return hasSamplePlan(selection);
        const caps = refs.current.capabilities; return Boolean(!refs.current.accessNotice && narrationAvailable(caps) && caps && selection.provider === caps.narration.provider && selection.model === caps.narration.model && selection.format === caps.narration.codec && caps.narration.voices.some(voice => voice.id === selection.voiceId && voice.language === selection.language));
      },
      async request(selection, part, operationId, playbackId, signal) {
        if (refs.current.snapshot.diary.purpose === 'sample') {
          const latest = await repository.getTakeSnapshot(selection.diaryId, selection.takeId);
          if (!matchingGuard((selection as GuardedSelection).guard, latest.guard) || !hasSamplePlan(selection)) throw new Error('Sample changed.');
          const plan = planNarration({ text: selection.text, cues: selection.cues, delivery: selection.delivery, rulesVersion: selection.rulesVersion });
          return loadSamplePart(selection, part, plan.parts.length, signal);
        }
        const caps = refs.current.capabilities; if (!caps) throw new Error('Unavailable');
        const fresh = await getCapabilities(signal); const guarded = selection as GuardedSelection;
        const latest = await repository.getTakeSnapshot(selection.diaryId, selection.takeId);
        if (fresh.mode !== caps.mode || fresh.serverProfile !== latest.diary.profile || !narrationAvailable(fresh) || fresh.narration.provider !== selection.provider || fresh.narration.model !== selection.model || fresh.narration.codec !== selection.format || !fresh.narration.voices.some(voice => voice.id === selection.voiceId && voice.language === selection.language) || !matchingGuard(guarded.guard, latest.guard)) throw new Error('Unavailable');
        const plan = planNarration({ text: selection.text, cues: selection.cues, delivery: selection.delivery, rulesVersion: selection.rulesVersion });
        try {
          return await requestNarration({ playbackId, partIndex: part.index, partCount: plan.parts.length, language: selection.language, voiceId: selection.voiceId, delivery: selection.delivery, text: part.text, emotion: part.emotion, soundAfter: part.soundAfter, rulesVersion: 1 }, fresh.mode, operationId, { provider: selection.provider, model: selection.model, format: selection.format }, signal);
        } catch (caught) {
          if (caught instanceof ApiRequestError && (caught.status === 401 || caught.status === 403)) setAccessNotice(caught.message);
          throw caught;
        }
      },
      media: { ...media, async play(index, restart) {
        const selected = selectedRef.current;
        await media.play(index, restart);
        if (!selected || selectedRef.current !== selected) return;
        try {
          const part = planNarration({ text: selected.text, cues: selected.cues, delivery: selected.delivery, rulesVersion: selected.rulesVersion }).parts[index];
          await repository.touchAudio(selected.diaryId, audioCacheKey({ diaryId: selected.diaryId, takeId: selected.takeId, text: selected.text, language: selected.language, voiceId: selected.voiceId, provider: selected.provider, model: selected.model, format: selected.format, delivery: selected.delivery, rulesVersion: selected.rulesVersion, partIndex: index, finalScript: part.finalScript }));
        } catch { /* A replay timestamp is optional; a failed annotation must not masquerade as blocked playback. */ }
      } },
      lock: withPlaybackLock,
    });
  }, [repository]);
  useEffect(() => controller.subscribe(render), [controller]);
  useEffect(() => () => controller.dispose(), [controller]);
  useEffect(() => { const subscription = liveQuery(() => repository.listAudio(snapshot.diary.diaryId, snapshot.take.takeId)).subscribe({ next: setCached, error: () => setCached([]) }); return () => subscription.unsubscribe(); }, [repository, snapshot.diary.diaryId, snapshot.take.takeId]);
  const isSample = snapshot.diary.purpose === 'sample';
  const voices: VoiceChoice[] = isSample ? sampleVoices(text, language) : [];
  for (const voice of !isSample ? capabilities?.narration.voices.filter(voice => voice.language === language).slice(0, 2) ?? [] : []) {
    const provider = capabilities?.narration.provider ?? 'disabled'; const model = capabilities!.narration.model; const format = capabilities?.narration.codec ?? '';
    voices.push({ key: JSON.stringify([voice.id, provider, model, format]), id: voice.id, label: voice.label, provider, model, format, saved: false });
  }
  for (const clip of cached.filter(clip => clip.text === text && clip.language === language)) {
    const key = JSON.stringify([clip.voiceId, clip.provider, clip.model, clip.format]);
    if (!voices.some(voice => voice.key === key)) voices.push({ key, id: clip.voiceId, label: t('Saved narrator · {name}', { name: clip.voiceId }), provider: clip.provider, model: clip.model, format: clip.format, saved: true });
  }
  const voiceKeys = JSON.stringify(voices.map(voice => voice.key));
  useEffect(() => { let active = true; const scope = `${snapshot.diary.diaryId}:${snapshot.take.style}:${language}`; const changed = preferenceScope.current !== scope; preferenceScope.current = scope; repository.getNarratorPreference(snapshot.diary.diaryId, snapshot.take.style, language).then(preference => { if (active) setChoiceKey(previous => !changed && voices.some(voice => voice.key === previous) ? previous : (voices.find(voice => voice.id === preference) ?? voices.find(voice => voice.id === capabilities?.narration.defaults[snapshot.take.style]) ?? voices[0])?.key ?? ''); }).catch(() => { if (active) setChoiceKey(voices[0]?.key ?? ''); }); return () => { active = false; }; }, [repository, snapshot.diary.diaryId, snapshot.take.style, language, voiceKeys]);
  const voice = voices.find(value => value.key === choiceKey);
  const localDirected = isSample && voice && hasSamplePlan({ diaryId: snapshot.diary.diaryId, takeId: snapshot.take.takeId,
    text, language, cues: snapshot.take.cues, voiceId: voice.id, provider: voice.provider, model: voice.model, format: voice.format, delivery: 'directed', rulesVersion: 1 });
  const directed = !translated && validateCues(text, snapshot.take.cues).some(cue => cue.emotion || cue.soundAfter) && Boolean(localDirected || (!isSample && capabilities?.narration.directionEnabled) || cached.some(clip => clip.text === text && clip.language === language && clip.voiceId === voice?.id && clip.provider === voice?.provider && clip.model === voice?.model && clip.format === voice?.format && clip.delivery === 'directed'));
  useEffect(() => { setDelivery(translated ? 'plain' : rememberedDelivery.current.get(language) ?? (directed ? 'directed' : 'plain')); }, [language, translated, directed]);
  const selection: GuardedSelection | null = voice ? { diaryId: snapshot.diary.diaryId, takeId: snapshot.take.takeId, guard: snapshot.guard, text, language, cues: translated ? [] : snapshot.take.cues, voiceId: voice.id, provider: voice.provider, model: voice.model, format: voice.format, delivery: directed ? delivery : 'plain', rulesVersion: 1 } : null;
  const selectionKey = JSON.stringify(selection);
  useEffect(() => { selectedRef.current = selection; setCachedComplete(false); if (selection) controller.select(selection); else controller.cancel(); return () => controller.cancel(); }, [controller, selectionKey]);
  const cacheRevision = JSON.stringify(cached.map(clip => [clip.cacheKey, clip.size]));
  useEffect(() => {
    let active = true;
    const inspect = async () => {
      if (!selection) { setCachedComplete(false); return; }
      try {
        const plan = planNarration({ text: selection.text, cues: selection.cues, delivery: selection.delivery, rulesVersion: 1 });
        for (const part of plan.parts) {
          const clip = await repository.getCachedAudio(selection.diaryId, audioCacheKey({ diaryId: selection.diaryId, takeId: selection.takeId, text: selection.text, language: selection.language, voiceId: selection.voiceId, provider: selection.provider, model: selection.model, format: selection.format, delivery: selection.delivery, rulesVersion: 1, partIndex: part.index, finalScript: part.finalScript }));
          if (!clip) { if (active) setCachedComplete(false); return; }
          await validateAudioBlob(clip.blob, selection.format);
        }
        if (active) setCachedComplete(true);
      } catch { if (active) setCachedComplete(false); }
    };
    void inspect(); return () => { active = false; };
  }, [repository, selectionKey, cacheRevision]);
  function closeSheet() { setChoose(false); narratorButton.current?.focus(); }
  useEffect(() => { if (choose) sheet.current?.querySelector<HTMLInputElement>('input:checked, input')?.focus(); }, [choose]);
  if (!voice) return <UnavailableNarration/>;
  const state = controller.state; const canPrepare = isSample ? Boolean(selection && hasSamplePlan(selection)) : !accessNotice && narrationAvailable(capabilities) && voice.provider === capabilities?.narration.provider && voice.model === capabilities?.narration.model && voice.format === capabilities?.narration.codec;
  return <section className="reading-audio" aria-label={t("Narration")}>
    <button className="quiet-button narrator-button" ref={narratorButton} aria-expanded={choose} onClick={() => setChoose(true)}>{t("Narrator · ")}{voice.model === 'macos-system-speech' ? voice.label.replace(/ · local sample$/u, '') : voice.label} <span aria-hidden="true">⌄</span></button>
    <span className="narrator-provenance">{voice.model === 'macos-system-speech' ? t("Saved sample audio") : voice.saved ? t("Saved recording") : voice.provider === 'sarvam' ? t("Story narration") : t("Example audio")}</span>
    {directed && <fieldset className="reading-delivery"><legend>{t("Delivery")}</legend>{(['directed', 'plain'] as const).map(value => <label key={value}><input type="radio" name="delivery" checked={delivery === value} onChange={() => { rememberedDelivery.current.set(language, value); setDelivery(value); }}/>{value === 'directed' ? t("Directed") : t("Plain")}</label>)}</fieldset>}
    <div className="reading-actions">{state.phase === 'preparing' ? <button className="quiet-button" onClick={() => controller.cancel()}>{t("Cancel audio")}</button> : state.phase === 'playing' ? <button className="button" onClick={() => controller.pause()}>{t("Pause")}</button> : state.phase === 'paused' || state.phase === 'ready' ? <button className="button" onClick={() => void controller.play()}>{state.phase === 'paused' ? t("Resume") : t("Play")}</button> : state.phase === 'failed' ? <button className="button" disabled={!canPrepare && !cachedComplete} onClick={() => void controller.listen({ allowRequest: !cachedComplete })}>{cachedComplete ? t("Retry saved audio") : t("Retry missing audio")}</button> : <button className="button" disabled={!cachedComplete && !canPrepare} onClick={() => void controller.listen({ allowRequest: !cachedComplete })}>{cachedComplete || state.phase === 'complete' ? t("Replay") : t("Listen")}</button>}</div>
    <p className="reading-status" role="status" aria-live="polite">{t(state.message)}</p>
    {accessNotice && <p className="form-error" role="alert">{t(accessNotice)}</p>}
    {canPrepare && capabilities?.mode === 'sarvam' && !cachedComplete && <p className="field-help">{t("Listen sends this displayed passage in ordered parts through the app server to Sarvam. Preparing missing audio may use paid credits.")}</p>}
    {state.phase === 'failed' && <p className="field-help">{isSample ? t("Your saved parts stay here. Retry loads only the missing local sample recording.") : capabilities?.mode === 'sarvam' ? t("Saved parts stay here. Preparing missing audio may cost credits. Retry only when you choose.") : t("Your saved parts stay here. Retry only when you choose.")}</p>}
    {state.warning && <p className="field-help">{state.warning === 'adjusted-direction' ? t("Some voice directions were adjusted.") : t("Audio quality checks were incomplete.")}</p>}
    <details className="playback-details"><summary>{t("Playback details")}</summary><p className="field-help">{voice.model === 'macos-system-speech' ? t("Saved sample recording") : voice.provider === 'fixture' ? t("Example audio") : t("Narration for this story")} · {cachedComplete ? t("Saved in this browser") : t("Only matching recordings can play")}</p>{localDirected && <p className="field-help">{t("Directed sample · a slower, softer final sentence.")}</p>}<GuideLink section="processing-details">{t("Service details")}</GuideLink></details>
    {choose && <div className="narrator-sheet" role="dialog" aria-modal="true" aria-label={t("Choose a narrator")} ref={sheet} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); closeSheet(); } else if (event.key === 'Tab') { const targets = [...(sheet.current?.querySelectorAll<HTMLElement>('input, button') ?? [])]; const first = targets[0]; const last = targets.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } } }}><fieldset><legend>{t("Choose a narrator")}</legend>{[voice, ...voices.filter(value => value.key !== voice.key)].slice(0, 2).map(value => <label key={value.key}><input type="radio" name="narrator" checked={choiceKey === value.key} onChange={() => { controller.cancel(); setChoiceKey(value.key); void repository.setNarratorPreference(snapshot.diary.diaryId, snapshot.take.style, language, value.id).catch(() => undefined); }}/>{value.label}{value.saved ? t(" · saved recordings") : ''}</label>)}</fieldset><button className="button" data-action-hint="done-narrator" onClick={closeSheet}>{t("Done")}</button></div>}
  </section>;
}
