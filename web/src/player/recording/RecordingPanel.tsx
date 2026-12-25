import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import type { RuntimeMode, ServerProfile } from '../../../../contracts/api';
import { ApiRequestError, getCapabilities } from '../../api/client';
import { transcribeRecording, type TranscriptionMode } from '../../api/transcriptions';
import { CaptureSession } from './capture-session';
import './recording.css';
export interface RecordingPanelProps { profile: ServerProfile | null; sourceKey: string; disabled?: boolean; isCurrent(signal?: AbortSignal): Promise<boolean>; onInsert(text: string): void }
class ReviewChanged extends Error {}

export function RecordingPanel({ profile, sourceKey, disabled = false, isCurrent, onInsert }: RecordingPanelProps) {
  const [capture] = useState(() => new CaptureSession());
  const state = useSyncExternalStore(listener => capture.subscribe(listener), () => capture.snapshot);
  const [mode, setMode] = useState<TranscriptionMode>('codemix'); const [text, setText] = useState<string | null>(null);
  const [runtime, setRuntime] = useState<RuntimeMode | null>(profile === 'mock' || profile === 'local' ? profile : null);
  const [liveTranscript, setLiveTranscript] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [retry, setRetry] = useState(false); const [inserting, setInserting] = useState(false);
  const action = useRef<{ controller: AbortController; id: string } | null>(null); const locked = useRef(false); const transcriptId = useId();
  function release() { action.current?.controller.abort(); action.current = null; locked.current = false; capture.cancel(); }
  function discard() { release(); setText(null); setError(''); setBusy(false); setInserting(false); setRetry(false); }
  useEffect(() => { setText(null); setError(''); setBusy(false); setInserting(false); setRetry(false); return () => { release(); }; }, [sourceKey]);
  useEffect(() => { if (disabled) discard(); }, [disabled]);
  useEffect(() => () => capture.dispose(), [capture]);
  useEffect(() => {
    if (profile !== 'sarvam') { setRuntime(profile); return; }
    const controller = new AbortController(); setRuntime(null);
    getCapabilities(controller.signal).then(value => { if (!controller.signal.aborted && value.serverProfile === profile && value.mode === 'sarvam' && value.allowedOperations.includes('transcriptions')) setRuntime(value.mode); }).catch(() => { /* Writing remains available without a processing session. */ });
    return () => controller.abort();
  }, [profile]);
  const available = !disabled && runtime !== null && runtime !== 'restricted';
  async function transcribe() {
    const recording = capture.snapshot.prepared;
    if (!recording || !available || locked.current) return;
    const request = { controller: new AbortController(), id: crypto.randomUUID() }; action.current = request; locked.current = true; setBusy(true); setError('');
    let timedOut = false; const timer = setTimeout(() => { timedOut = true; request.controller.abort(); }, 20000);
    try {
      if (!await isCurrent(request.controller.signal)) throw new ReviewChanged('This entry changed or is no longer here. Return to your diary before recording again.');
      if (action.current !== request) return;
      const capabilities = await getCapabilities(request.controller.signal);
      if (action.current !== request) return;
      if (capabilities.serverProfile !== profile || capabilities.mode !== runtime || !capabilities.allowedOperations.includes('transcriptions')) throw new ReviewChanged('The processing mode changed or transcription is unavailable. Reopen your diary before sending a recording.');
      if (!await isCurrent(request.controller.signal)) throw new ReviewChanged('This entry changed or is no longer here. Return to your diary before recording again.');
      if (action.current !== request || request.controller.signal.aborted) return;
      const result = await transcribeRecording(recording.wav, mode, capabilities.mode, request.id, request.controller.signal);
      if (action.current !== request || request.controller.signal.aborted) return;
      if (!await isCurrent(request.controller.signal)) throw new ReviewChanged('This entry changed or is no longer here. The transcript was not inserted.');
      if (action.current !== request) return;
      capture.cancel(); setText(result.transcript); setLiveTranscript(result.provider === 'sarvam'); setRetry(false);
    } catch (caught) {
      if (action.current !== request) return;
      if (timedOut) { setError('Transcription took too long. Your typed words are still here. Retry only when you choose.'); setRetry(true); }
      else if (request.controller.signal.aborted) return;
      else if (caught instanceof ReviewChanged) { capture.cancel(); setError(caught.message); setRetry(false); }
      else { setError(caught instanceof ApiRequestError ? caught.message : 'Transcription is unavailable. Your typed words are still here.'); setRetry(true); }
    } finally { clearTimeout(timer); if (action.current === request) { action.current = null; locked.current = false; setBusy(false); } }
  }
  async function insert() {
    if (text === null || !text.trim() || locked.current) return;
    const request = { controller: new AbortController(), id: crypto.randomUUID() }; action.current = request; locked.current = true; setInserting(true); setError('');
    try {
      const current = await isCurrent(request.controller.signal);
      if (action.current !== request) return;
      if (!current) throw new ReviewChanged('This entry changed or is no longer here. The transcript was not inserted.');
      onInsert(text); setText(null);
    } catch { if (action.current === request) setError('This entry changed or is no longer here. The transcript was not inserted.'); }
    finally { if (action.current === request) { action.current = null; locked.current = false; setInserting(false); } }
  }
  const capturing = state.phase === 'requesting' || state.phase === 'recording' || state.phase === 'preparing';
  const seconds = state.prepared ? Math.max(1, Math.ceil(state.prepared.durationSeconds)) : 0;
  return <section className="recording-panel" aria-label="Voice note">
    {text !== null ? <>
      <p className="recording-caption">{liveTranscript ? 'Transcribed by Sarvam · Saaras v4. Review before inserting.' : 'Fictional transcript · fixed example, independent of your recording.'}</p>
      <label className="field-label" htmlFor={transcriptId}>Transcript</label>
      <textarea id={transcriptId} value={text} disabled={inserting} onChange={event => setText(event.target.value)} rows={4}/>
      <p className="recording-caption">Check names, numbers and words such as “not”. Insert adds these words after your current draft. Save entry remains your choice.</p>
      <div className="recording-actions"><button className="quiet-button" onClick={() => void insert()} disabled={!text.trim() || inserting}>Insert transcript</button><button className="quiet-button" onClick={discard}>Discard transcript</button></div>
    </> : busy ? <><p role="status">{runtime === 'sarvam' ? 'Preparing your transcript…' : 'Preparing the fictional transcript…'}</p><button className="quiet-button" onClick={discard}>Cancel transcription</button></> : capturing ? <>
      <p role="status">{state.phase === 'requesting' ? 'Waiting for microphone permission…' : state.phase === 'preparing' ? 'Preparing your recording on this device…' : `Recording · ${state.elapsed} / 30 seconds`}</p>
      <div className="recording-actions">{state.phase === 'recording' && <button className="quiet-button" onClick={() => capture.stop()}>Stop recording</button>}<button className="quiet-button" onClick={discard}>Cancel recording</button></div>
    </> : state.prepared ? <>
      <p className="recording-caption">Recording ready · {seconds} {seconds === 1 ? 'second' : 'seconds'}. {state.prepared.limited ? 'Only the first 30 seconds were prepared. ' : ''}The clip stays only in memory until you transcribe, discard or leave this page.</p>
      <p className="recording-consent">{runtime === 'sarvam' ? 'Transcribe sends only this clip through this app server to Sarvam for transcription. It may use paid credits. Your typed entry stays on this device.' : 'Transcribe sends only this clip to this app server. It returns a fixed fictional transcript, independent of what you recorded. No cloud provider is used.'}</p>
      <fieldset className="recording-modes"><legend>Transcription mode</legend><label><input type="radio" name={transcriptId} checked={mode === 'codemix'} onChange={() => setMode('codemix')}/>Hindi, English or Hinglish</label><label><input type="radio" name={transcriptId} checked={mode === 'transcribe'} onChange={() => setMode('transcribe')}/>Single language</label></fieldset>
      <div className="recording-actions"><button className="quiet-button" disabled={!available} onClick={() => void transcribe()}>{retry ? 'Retry transcription' : 'Transcribe'}</button><button className="quiet-button" onClick={discard}>Discard recording</button></div>
    </> : <div className="recording-actions"><button className="quiet-button" disabled={!available} onClick={() => { discard(); void capture.start(); }}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg> Record</button><span className="recording-caption">Up to 30 seconds. Nothing is sent until you choose Transcribe.</span></div>}
    {(error || state.error) && <p className="form-error" role="alert">{error || state.error}</p>}
    {!available && <p className="recording-caption">Transcription is unavailable here. You can still write your entry.</p>}
  </section>;
}
