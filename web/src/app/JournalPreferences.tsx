import { useInterfaceLanguage } from './InterfaceLanguage';
import { useEffect, useRef, useState } from 'react';
import type { Capabilities, SpeechLanguage } from '../../../contracts/api';
import { languageNames } from '../../../contracts/languages';
import { defaultRecordingPreferences, type BookArtworkId, type RecordingPreferences } from '../domain/preferences';
import { bookArtwork } from '../book/artwork';
import { useWorkspace } from './WorkspaceContext';

export function JournalPreferences({ capabilities }: { capabilities: Capabilities | null }) {
  const { t } = useInterfaceLanguage();
  const { diary, repository, setDiary, profile, purpose } = useWorkspace();
  const [recording, setRecording] = useState<RecordingPreferences>({ ...defaultRecordingPreferences, ...diary?.recordingPreferences });
  const [artwork, setArtwork] = useState<BookArtworkId>(diary?.bookArtwork ?? 'doors');
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const languages = capabilities?.languageSupport?.transcriptions ?? capabilities?.languages ?? (['en-IN', 'hi-IN'] as const);
  const changed = JSON.stringify(recording) !== JSON.stringify({ ...defaultRecordingPreferences, ...diary?.recordingPreferences }) || artwork !== (diary?.bookArtwork ?? 'doors');
  async function save() {
    if (!diary || busy) return; setBusy(true); setError(''); setMessage('');
    try { const next = await repository.setPreferences(diary.diaryId, { recordingPreferences: recording, bookArtwork: artwork }); if (!active.current) return; setDiary(next); setMessage('Preferences saved in this browser.'); }
    catch { if (!active.current) return; setError('Preferences could not be saved. Your writing and book are still here.'); }
    finally { if (active.current) setBusy(false); }
  }
  return <section className="settings-section journal-preferences" aria-labelledby="recording-settings-title">
    <h2 id="recording-settings-title">{t("Recording and transcription")}</h2>
    <p>{t("Choose how a new recording starts. You always review the transcript before inserting it.")}</p>
    <label className="preference-field">{t("Default speech language")}<select value={recording.languageCode} disabled={busy || !diary} onChange={event => setRecording(value => ({ ...value, languageCode: event.target.value as SpeechLanguage | 'unknown' }))}><option value="unknown">{t("Detect automatically")}</option>{languages.map(language => <option key={language} value={language}>{t(languageNames[language])}</option>)}</select></label>
    <label className="preference-field">{t("Transcript format")}<select value={recording.mode} disabled={busy || !diary} onChange={event => setRecording(value => ({ ...value, mode: event.target.value as RecordingPreferences['mode'] }))}><option value="codemix">{t("Mixed languages · keep English words")}</option><option value="transcribe">{t("Original language")}</option></select></label>
    <label className="preference-check"><input type="checkbox" checked={recording.autoTranscribe} disabled={busy || !diary || purpose === 'sample'} onChange={event => setRecording(value => ({ ...value, autoTranscribe: event.target.checked }))}/>{t("Transcribe automatically after stopping")}</label>
    <p className="field-help">{profile === 'sarvam' ? t("When enabled, stopping a new recording sends it to Sarvam through this app server and may use paid credits. Turning this on never sends an existing clip.") : t("This session returns fictional transcript examples. Live transcription sends new recordings through this app server to Sarvam and may use paid credits.")}{t(" Turn this off to play back the clip and choose Transcribe yourself.")}</p>
    <h2 className="artwork-settings-title">{t("Book illustrations")}</h2>
    <fieldset className="artwork-options"><legend className="sr-only">{t("Book artwork")}</legend>{(Object.entries(bookArtwork) as [BookArtworkId, typeof bookArtwork.doors][]).map(([id, item]) => <label key={id}><img src={item.src} alt="" width="180" height="120" loading="lazy"/><span><input type="radio" name="book-artwork" value={id} checked={artwork === id} disabled={busy || !diary} onChange={() => setArtwork(id)}/>{t(item.label)}</span></label>)}</fieldset>
    <p className="field-help">{t("Included artwork sets the atmosphere of your cover and chapters. It comes from this app’s approved illustrations and is not generated from your private entries. Choosing artwork uses no credits.")}</p>
    <button className="button" disabled={busy || !diary || !changed} onClick={() => void save()}>{busy ? t("Saving preferences…") : t("Save preferences")}</button>
    {message && <p role="status" className="field-help">{t(message)}</p>}{error && <p role="alert" className="form-error">{t(error)}</p>}
  </section>;
}
