import { useInterfaceLanguage } from '../../app/InterfaceLanguage';
import type { SpeechLanguage } from '../../../../contracts/api';
import { languageNames } from '../../../../contracts/languages';
import { defaultRecordingPreferences, type RecordingPreferences } from '../../domain/preferences';
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { RuntimeMode, ServerProfile } from '../../../../contracts/api';
import { ApiRequestError, getCapabilities } from '../../api/client';
import { transcribeRecording, type TranscriptionMode } from '../../api/transcriptions';
import { CaptureSession } from './capture-session';
import { TranscriptionSequence, type TranscriptionProgress } from './transcription-sequence';
import { RECORDING_SECONDS, TRANSCRIPTION_PART_SECONDS } from './limits';
import { DIARY_TEXT_LIMIT, textLength } from '../../domain/input-limits';
import { RecordingOptions } from './RecordingOptions';
import { Icon } from '../../components/Icon';
import './recording.css';
export interface RecordingPanelProps { profile: ServerProfile | null; sourceKey: string; disabled?: boolean; children?: ReactNode; insertLimit?: number; isCurrent(signal?: AbortSignal): Promise<boolean>; onInsert(text: string): boolean | void; preferences?: RecordingPreferences; onPreferencesChange?(preferences: RecordingPreferences): void; onActivityChange?(active: boolean): void }
class ReviewChanged extends Error {}

export function RecordingPanel({ profile, sourceKey, disabled = false, children, insertLimit = DIARY_TEXT_LIMIT, isCurrent, onInsert, preferences, onPreferencesChange, onActivityChange }: RecordingPanelProps) {
  const { t, locale } = useInterfaceLanguage();
  const [capture] = useState(() => new CaptureSession());
  const state = useSyncExternalStore(listener => capture.subscribe(listener), () => capture.snapshot);
  const [mode, setMode] = useState<TranscriptionMode>(preferences?.mode ?? defaultRecordingPreferences.mode);
  const [languageCode, setLanguageCode] = useState<SpeechLanguage | 'unknown'>(preferences?.languageCode ?? 'unknown');
  const [autoTranscribe, setAutoTranscribe] = useState(preferences?.autoTranscribe ?? false);
  const autoForClip = useRef(false); const autoHandled = useRef<Blob | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false); const optionsButton = useRef<HTMLButtonElement>(null); const optionsId = useId();
  const [previewUrl, setPreviewUrl] = useState('');
  const [choices, setChoices] = useState<readonly SpeechLanguage[]>(['en-IN', 'hi-IN']);
  function choose(patch: Partial<RecordingPreferences>) {
    const next = { languageCode, mode, autoTranscribe, ...patch };
    setMode(next.mode); setLanguageCode(next.languageCode); setAutoTranscribe(next.autoTranscribe); onPreferencesChange?.(next);
  }
  const [text, setText] = useState<string | null>(null);
  const [runtime, setRuntime] = useState<RuntimeMode | null>(profile === 'mock' || profile === 'local' ? profile : null);
  const [liveTranscript, setLiveTranscript] = useState(false);
  const [checking, setChecking] = useState(profile === 'sarvam');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [retry, setRetry] = useState(false); const [inserting, setInserting] = useState(false);
  const sequence = useRef<TranscriptionSequence | null>(null);
  const [progress, setProgress] = useState<TranscriptionProgress | null>(null);
  const [blocked, setBlocked] = useState(false);
  const action = useRef<{ controller: AbortController; id: string } | null>(null); const locked = useRef(false); const transcriptId = useId();
  const transcriptField = useRef<HTMLTextAreaElement>(null);
  const transcribeButton = useRef<HTMLButtonElement>(null);
  function release() { autoForClip.current = false; autoHandled.current = null; action.current?.controller.abort(); action.current = null; locked.current = false; capture.cancel(); sequence.current = null; }
  function discard() { setOptionsOpen(false); release(); setText(null); setError(''); setBusy(false); setInserting(false); setRetry(false); setProgress(null); setBlocked(false); }
  useEffect(() => { setText(null); setError(''); setBusy(false); setInserting(false); setRetry(false); setProgress(null); setBlocked(false); return () => { release(); }; }, [sourceKey]);
  useEffect(() => { if (disabled) discard(); }, [disabled]);
  useEffect(() => () => capture.dispose(), [capture]);
  useEffect(() => {
    if (profile !== 'sarvam') { setRuntime(profile); setChecking(false); return; }
    const controller = new AbortController(); setRuntime(null); setChecking(true);
    getCapabilities(controller.signal).then(value => { if (!controller.signal.aborted && value.serverProfile === profile) { setChoices(value.languageSupport?.transcriptions ?? value.languages); if (value.mode === 'sarvam' && value.allowedOperations.includes('transcriptions')) setRuntime(value.mode); } }).catch(() => { /* Writing remains available without a processing session. */ }).finally(() => { if (!controller.signal.aborted) setChecking(false); });
    return () => controller.abort();
  }, [profile]);
  const available = !disabled && runtime !== null && runtime !== 'restricted';
  async function transcribe() {
    setOptionsOpen(false);
    const recording = capture.snapshot.prepared;
    if (!recording || !available || locked.current || blocked) return;
    const request = { controller: new AbortController(), id: crypto.randomUUID() }; action.current = request; locked.current = true; setBusy(true); setError('');
    let timedOut = false; let timer: ReturnType<typeof setTimeout> | undefined;
    const boundPart = () => { clearTimeout(timer); timer = setTimeout(() => { timedOut = true; request.controller.abort(); }, 20000); };
    boundPart();
    try {
      if (!sequence.current || sequence.current.recording !== recording.wav || sequence.current.mode !== mode || sequence.current.languageCode !== languageCode) {
        const prepared = await TranscriptionSequence.create(recording.wav, mode, request.controller.signal, languageCode);
        if (action.current !== request) return;
        sequence.current = prepared;
      }
      const result = await sequence.current.run(async (part, index) => {
        boundPart();
        if (!await isCurrent(request.controller.signal)) throw new ReviewChanged('This entry changed or is no longer here. Return to your diary before recording again.');
        if (action.current !== request || request.controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const capabilities = await getCapabilities(request.controller.signal);
        if (action.current !== request || request.controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        if (capabilities.serverProfile !== profile || capabilities.mode !== runtime || !capabilities.allowedOperations.includes('transcriptions') || languageCode !== 'unknown' && !(capabilities.languageSupport?.transcriptions ?? capabilities.languages).includes(languageCode)) throw new ReviewChanged('The processing mode changed or transcription is unavailable. Reopen your diary before sending a recording.');
        if (!await isCurrent(request.controller.signal)) throw new ReviewChanged('This entry changed or is no longer here. Return to your diary before recording again.');
        if (action.current !== request || request.controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const partId = index === 0 ? request.id : crypto.randomUUID();
        const completed = await transcribeRecording(part, mode, capabilities.mode, partId, request.controller.signal, languageCode);
        if (!await isCurrent(request.controller.signal)) throw new ReviewChanged('This entry changed or is no longer here. The transcript was not inserted.');
        return completed;
      }, request.controller.signal, value => { if (action.current === request) setProgress(value); });
      if (action.current !== request || request.controller.signal.aborted) return;
      capture.cancel(); sequence.current = null; setProgress(null); setText(result.transcript); setLiveTranscript(result.provider === 'sarvam'); setRetry(false);
    } catch (caught) {
      if (action.current !== request) return;
      if (timedOut) { setError(runtime === 'sarvam' ? 'Transcription timed out. Processing needs operator review before another upload.' : 'Transcription took too long. Your typed words are still here. Retry only when you choose.'); setRetry(runtime !== 'sarvam'); if (runtime === 'sarvam') setBlocked(true); }
      else if (request.controller.signal.aborted) return;
      else if (caught instanceof ReviewChanged) { capture.cancel(); sequence.current = null; setError(caught.message); setRetry(false); }
      else {
        setError(caught instanceof ApiRequestError ? caught.message : 'Transcription is unavailable. Your typed words are still here.');
        const uncertainLive = runtime === 'sarvam' && (!(caught instanceof ApiRequestError) || caught.status === 504);
        if (uncertainLive) setError('Transcription did not finish reliably. Processing needs operator review before another upload. Completed parts remain on this page.');
        const canRetry = !uncertainLive && (!(caught instanceof ApiRequestError) || caught.response.retryable);
        setRetry(canRetry);
        if (!canRetry) { if (sequence.current?.completed) setBlocked(true); else { capture.cancel(); sequence.current = null; } }
      }
    } finally { clearTimeout(timer); if (action.current === request) { action.current = null; locked.current = false; setBusy(false); } }
  }
  useEffect(() => {
    const wav = state.prepared?.wav;
    if (!wav || typeof URL.createObjectURL !== 'function') { setPreviewUrl(''); return; }
    const url = URL.createObjectURL(wav); setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [state.prepared?.wav]);
  useEffect(() => {
    const wav = state.prepared?.wav;
    if (wav && available && autoForClip.current && autoHandled.current !== wav && !blocked) {
      autoHandled.current = wav; void transcribe();
    }
  }, [state.prepared?.wav, available]);
  async function insert() {
    if (text === null || !text.trim() || locked.current) return;
    const request = { controller: new AbortController(), id: crypto.randomUUID() }; action.current = request; locked.current = true; setInserting(true); setError('');
    try {
      const current = await isCurrent(request.controller.signal);
      if (action.current !== request) return;
      if (!current) throw new ReviewChanged('This entry changed or is no longer here. The transcript was not inserted.');
      if (textLength(text) > insertLimit || onInsert(text) === false) { setError('Shorten the transcript to fit the 2,000-character entry before inserting. Your transcript remains here.'); return; }
      setText(null);
    } catch { if (action.current === request) setError('This entry changed or is no longer here. The transcript was not inserted.'); }
    finally { if (action.current === request) { action.current = null; locked.current = false; setInserting(false); } }
  }
  const capturing = state.phase === 'requesting' || state.phase === 'recording' || state.phase === 'preparing';
  const seconds = state.prepared ? Math.max(1, Math.ceil(state.prepared.durationSeconds)) : 0;
  const reviewing = text !== null;
  const active = reviewing || busy || capturing || Boolean(state.prepared);
  useEffect(() => { onActivityChange?.(active); }, [active, onActivityChange]);
  useEffect(() => () => { onActivityChange?.(false); }, [onActivityChange]);
  const completedParts = sequence.current?.completed ?? 0;
  const optionsControl = <button className="recording-options-toggle" ref={optionsButton} aria-label={t('Recording options')} aria-haspopup="dialog" aria-expanded={optionsOpen} aria-controls={optionsId} data-action-hint="recording-options" disabled={!available} onClick={() => setOptionsOpen(true)}><Icon name="filter"/></button>;
  const tooLongToInsert = text !== null && textLength(text) > insertLimit;
  useEffect(() => { if (reviewing) transcriptField.current?.focus({ preventScroll: true }); }, [reviewing]);
  useEffect(() => { if (state.prepared && !busy && !reviewing) transcribeButton.current?.focus({ preventScroll: true }); }, [state.prepared, busy, reviewing]);
  return <section className={`recording-panel${active ? ' recording-panel--active' : ''}`} aria-label={t("Voice note")}>
    <div className="recording-toolbar">
      <div className="recording-actions">
        {reviewing ? <p className="recording-caption">{t("Review transcript")}</p> : busy ? <><p role="status">{progress && progress.total > 1 ? t('Preparing part {current} of {total}…', { current: progress.current, total: progress.total }) : runtime === 'sarvam' ? t("Preparing your transcript…") : t("Preparing the fictional transcript…")}</p><button className="quiet-button" onClick={discard}>{t("Cancel transcription")}</button></> : capturing ? <>
          <p role="status">{state.phase === 'requesting' ? t("Waiting for microphone permission…") : state.phase === 'preparing' ? t("Preparing your recording on this device…") : t('Recording · {elapsed} / {limit} seconds', { elapsed: state.elapsed, limit: RECORDING_SECONDS })}</p>
          {state.phase === 'recording' && <button className="button" onClick={() => capture.stop()}>{t("Stop recording")}</button>}<button className="quiet-button" onClick={discard}>{t("Cancel recording")}</button>
        </> : state.prepared ? <><p className="recording-caption">{t("Recording ready · ")}{seconds} {seconds === 1 ? t("second") : t("seconds")}</p>{optionsControl}</> : <div className="recording-split"><button className="quiet-button recording-start" aria-label={t('Record')} data-action-hint={autoTranscribe ? 'record-auto' : undefined} aria-describedby={`${transcriptId}-notice${autoTranscribe ? ` ${transcriptId}-auto` : ''}`} disabled={!available} onClick={() => { discard(); autoForClip.current = autoTranscribe; void capture.start(); }}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>{t("Record")}{autoTranscribe && <small className="recording-auto-badge" aria-hidden="true">{t('Auto')}</small>}</button>{optionsControl}</div>}
      </div>
      {children}
    </div>
    {optionsOpen && !reviewing && !busy && !capturing && <RecordingOptions id={optionsId} anchor={optionsButton} onClose={() => setOptionsOpen(false)}><div className="recording-preferences">
      <label className="recording-language" htmlFor={`${transcriptId}-language`}>{t("Speech language")}<select id={`${transcriptId}-language`} value={languageCode} disabled={!available || completedParts > 0 || blocked} onChange={event => choose({ languageCode: event.target.value as SpeechLanguage | 'unknown' })}><option value="unknown">{t("Detect automatically")}</option>{choices.map(language => <option key={language} value={language}>{t(languageNames[language])}</option>)}</select></label>
      <label className="recording-language" htmlFor={`${transcriptId}-mode`}>{t("Transcript format")}<select id={`${transcriptId}-mode`} value={mode} disabled={!available || completedParts > 0 || blocked} onChange={event => choose({ mode: event.target.value as TranscriptionMode })}><option value="codemix">{t("Mixed languages · keep English words")}</option><option value="transcribe">{t("Original language")}</option></select></label>
      {!state.prepared && <label className="recording-auto"><input type="checkbox" checked={autoTranscribe} disabled={!available} onChange={event => choose({ autoTranscribe: event.target.checked })}/>{t("Transcribe after I stop")}</label>}
    </div>
      {autoTranscribe && !state.prepared && <p className="recording-options-help">{runtime === 'sarvam' ? t("Auto-transcribe sends new clips after Stop. Charges may apply.") : t("Auto-transcribe is on for new clips. This preview returns sample text.")}{t(" Review before inserting.")}</p>}
    </RecordingOptions>}
    {!active && autoTranscribe && <p id={`${transcriptId}-auto`} className="sr-only">{runtime === 'sarvam' ? t("Auto-transcribe sends new clips after Stop. Charges may apply.") : t("Auto-transcribe is on for new clips. This preview returns sample text.")}{t(" Review before inserting.")}</p>}
    {!active && <p id={`${transcriptId}-notice`} className="sr-only">{checking ? t("Checking transcription availability.") : available ? t("Record up to 2 minutes. Play back the clip before choosing Transcribe.") : t("Recording is unavailable. You can still write your entry.")}</p>}
    {!active && !checking && !available && <p className="recording-caption" role="status">{t("Recording is unavailable. You can still write your entry.")}</p>}
    {reviewing ? <div className="recording-review">
      <p className="recording-caption">{liveTranscript ? t("Transcript ready. Review before inserting.") : t("Fictional transcript, independent of your recording.")}</p>
      <label className="field-label" htmlFor={transcriptId}>{t("Transcript")}</label>
      <textarea ref={transcriptField} id={transcriptId} dir="auto" value={text ?? ''} disabled={inserting} onChange={event => setText(event.target.value)} rows={3}/>
      <details className="recording-details"><summary>{t("Transcript help")}</summary><p className="recording-caption">{t("Check names, numbers and words such as “not”. Insert adds these words after your current draft. Save entry remains your choice.")}</p></details>
      <p className="recording-caption">{textLength(text ?? '').toLocaleString(locale)}{t(" characters · ")}{insertLimit.toLocaleString(locale)}{t(" available in this entry.")}{tooLongToInsert && t(" Shorten this transcript before inserting; your words are kept here.")}</p>
      <div className="recording-actions"><button className="button" onClick={() => void insert()} disabled={!text?.trim() || inserting || tooLongToInsert}>{t("Insert transcript")}</button><button className="quiet-button" onClick={discard}>{t("Discard transcript")}</button></div>
    </div> : !busy && state.prepared ? <div className="recording-review">
      {previewUrl && <div className="recording-playback"><audio controls preload="metadata" src={previewUrl} aria-label={t("Recording playback")}/></div>}
      {state.prepared.limited && <p className="recording-caption">{t("Only the first 2 minutes were prepared.")}</p>}
      <p className="recording-consent">{runtime === 'sarvam' ? t("Transcribe sends this clip to Sarvam and may use credits.") : t("This preview returns a sample transcript, independent of your recording.")}</p>
      <details className="recording-details"><summary>{t("Recording details")}</summary><p className="recording-caption">{t("Playback stays on this device. The clip stays in memory until you transcribe, discard or leave.")}</p>{seconds > TRANSCRIPTION_PART_SECONDS && <p className="recording-consent">{Math.ceil(seconds / TRANSCRIPTION_PART_SECONDS)}{t(" parts of up to 30 seconds.")}{runtime === 'sarvam' ? t(" Each new part may use credits.") : ''}{t(" Completed parts are reused if you choose Retry.")}</p>}</details>
      {completedParts > 0 && <><p className="recording-caption">{completedParts}{t(" of ")}{sequence.current?.total}{t(" parts completed. Kept only while this page stays open.")}</p><details className="completed-transcript"><summary>{t("Completed transcript parts")}</summary><p>{sequence.current?.transcriptSoFar}</p></details></>}

      <div className="recording-actions">{!blocked && <button ref={transcribeButton} className="button" disabled={!available} onClick={() => void transcribe()}>{retry ? completedParts ? t("Retry remaining parts") : t("Retry transcription") : t("Transcribe")}</button>}<button className="quiet-button" onClick={discard}>{t("Discard recording")}</button></div>
    </div> : null}
    {(error || state.error) && <p className="form-error" role="alert">{t(error || state.error || "")}</p>}
  </section>;
}
