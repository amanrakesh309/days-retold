import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useReducer, useRef, useState } from 'react';
import { useWorkspace } from '../app/WorkspaceContext';
import { DraftSession } from '../app/draft-session';
import type { CorrectionGuard, Entry } from '../storage';
import { CorrectionImpact } from './CorrectionImpact';
import { EntryProgress } from './EntryProgress';
import { DiaryDate } from './DiaryDate';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EntryRetellings, TwistEntryLink } from './EntryRetellings';
import { RecordingPanel } from '../player/recording/RecordingPanel';
import { isCurrentDraft } from '../player/recording/draft-guard';
import { GrowingTextarea } from '../components/GrowingTextarea';
import { DIARY_TEXT_LIMIT, textLength } from '../domain/input-limits';
import './composer.css';

export function EntryEditor({ entry, editing = false, showDate = true, onCancel, onNew, onSaved, newDisabled = false, pageTurning = false, focusOnOpen = false, onPageActivity }: {
  entry: Entry; editing?: boolean; showDate?: boolean; onCancel?(): void; onNew?(): void; onSaved?(entry: Entry): void; newDisabled?: boolean; pageTurning?: boolean; focusOnOpen?: boolean; onPageActivity?(busy: boolean): void;
}) {
  const { t, locale } = useInterfaceLanguage();
  const { repository, sessions, volatileText, setVolatileText, refresh, profile, purpose, diary, setDiary } = useWorkspace();
  const key = `${entry.diaryId}:${entry.entryId}`;
  const preferencesActive = useRef(true);
  useEffect(() => { preferencesActive.current = true; return () => { preferencesActive.current = false; }; }, []);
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
  const [revising, setRevising] = useState(false);
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const writing = useRef<HTMLTextAreaElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const [recordingActive, setRecordingActive] = useState(false);
  const [impact,setImpact]=useState<CorrectionGuard|null>(null);
  const saved = !revising && (session.committed || (!editing && session.entry.originalText !== null));
  const editingMode = editing || revising;
  useEffect(() => session.subscribe(render), [session]);
  useEffect(() => { onPageActivity?.(recordingActive); }, [onPageActivity, recordingActive]);
  useEffect(() => {
    if (saved) savedHeading.current?.focus({ preventScroll: !focusOnOpen });
    else if (editingMode || focusOnOpen) writing.current?.focus({ preventScroll: !focusOnOpen });
  }, [saved, editingMode, focusOnOpen]);
  useEffect(() => {
    if (volatileText) { session.change(volatileText); setVolatileText(''); }
  }, [session, volatileText, setVolatileText]);
  async function cancel() {
    try {
      await session.discard();
      if (onCancel) { sessions.delete(key); onCancel(); }
      else setRevising(false);
    }
    catch { setActionError('Your edit could not be discarded. Your words are still here; copy them before leaving.'); }
  }
  async function save(confirmed?:CorrectionGuard) {
    if(session.saving || recordingActive) return;
    setActionError('');
    try {
      const review=confirmed ?? await session.previewCorrection();
      if(!confirmed && session.text!==session.entry.originalText && review.count>0) {setImpact(review);return;}
      await session.save(review);
      if(session.committed && !session.error) { setImpact(null); setRevising(false); if (preferencesActive.current) onSaved?.(session.entry); }
      else if(confirmed) {
        setActionError(session.error ?? 'This correction could not be saved. Review the impact before trying again.');
        const updated=await session.previewCorrection();setImpact(updated);
      }
    } catch {setActionError('The entry or book changed, or storage is unavailable. Your edited words are still here. Review the impact again before saving.');}
  }
  const length = textLength(session.text);
  const tooLong = length > DIARY_TEXT_LIMIT;
  const insertLimit = Math.max(0, DIARY_TEXT_LIMIT - length - (session.text ? 2 : 0));
  const saveControls = <>
    <div className="composer-save-actions"><button ref={saveButton} className="button composer-save-button" aria-label={editingMode ? t("Save changes") : t("Save entry")} disabled={session.saving || pageTurning || recordingActive || !session.text.trim() || tooLong} onClick={() => void save()}>{editingMode ? t("Save changes") : t("Save")}</button>{editingMode && <button className="quiet-button" onClick={() => void cancel()} disabled={session.saving || pageTurning}>{t("Cancel edit")}</button>}</div>
  </>;
  return <section className={`entry-editor${saved ? ' entry-editor--saved' : ''}`}>
    {showDate && <DiaryDate date={entry.localDate}/>}
    {saved ? <>
      <div className="saved-entry-heading"><h1 id={`saved-entry-${entry.entryId}`} ref={savedHeading} tabIndex={-1}>{t("Saved entry")}</h1><div className="saved-entry-controls"><button className="quiet-button" disabled={pageTurning} onClick={() => setRevising(true)}>{t("Edit")}</button><TwistEntryLink entryId={session.entry.entryId}/>{onNew && <button className="quiet-button" onClick={onNew} disabled={newDisabled}>{t("New entry")}</button>}</div></div>
      <EntryProgress saved pending={false} error={false} dirty={false} hasText/>
      <p role="status" className="sr-only">{session.committed ? t("Entry saved") : ""}</p>
      <div className="saved-original-panel"><p className="note-label">{t("YOUR ORIGINAL")}</p><p className="original-prose ruled-entry">{session.entry.originalText}</p></div>
      <EntryRetellings entryId={session.entry.entryId} showActions={false}/>
    </> : <>
      <h1>{editingMode ? t("A little room to revise.") : t("What stayed with you today?")}</h1>
      {editingMode && <p className="editing-note">{t("Your saved original stays unchanged until you choose Save changes.")}</p>}
      <EntryProgress saved={false} pending={session.pending > 0} error={Boolean(session.error || actionError)} dirty={session.dirty} voiceNote={recordingActive} hasText={Boolean(session.text.trim())}/>
      <div className="diary-composer">
        <label className="sr-only" htmlFor={`entry-${entry.entryId}`}>{t("What stayed with you today?")}</label>
        <GrowingTextarea ref={writing} id={`entry-${entry.entryId}`} className="diary-writing" value={session.text} onChange={event => session.change(event.target.value)} disabled={session.saving || pageTurning} placeholder={t("A conversation. A small victory. A thought you don’t want to lose…")} spellCheck rows={3} aria-invalid={tooLong || undefined} aria-describedby={`entry-${entry.entryId}-length`}/>
        <p id={`entry-${entry.entryId}-length`} className={`entry-length${tooLong ? ' entry-length--over' : ''}`}>{length.toLocaleString(locale)}{t(" / 2,000 characters")}{tooLong && t(" · Shorten the entry before saving. Your words remain here.")}</p>
        {purpose === 'personal' ? <RecordingPanel onActivityChange={setRecordingActive} preferences={diary?.recordingPreferences} onPreferencesChange={preferences => { if (!diary) return; void repository.setPreferences(diary.diaryId, { recordingPreferences: preferences }).then(next => { if (preferencesActive.current) setDiary(next); }).catch(() => { if (preferencesActive.current) setActionError('Recording preferences could not be saved. Your words are still here.'); }); }} insertLimit={insertLimit} profile={profile} sourceKey={`${session.entry.diaryId}:${session.entry.entryId}:${session.entry.revision}`} disabled={session.saving || pageTurning} isCurrent={signal => isCurrentDraft(repository, session, profile, signal)} onInsert={transcript => { const next = session.text ? `${session.text}\n\n${transcript}` : transcript; if (textLength(next) > DIARY_TEXT_LIMIT) return false; session.change(next); writing.current?.focus(); return true; }}>
          {saveControls}
        </RecordingPanel> : <div className="composer-toolbar">{saveControls}</div>}
      </div>
      {!impact && (session.error || actionError) && <div className="save-error" role="alert"><p>{t(session.error || actionError)}</p><div className="inline-actions"><button className="quiet-button" onClick={() => void save()}>{t("Retry save")}</button><button className="quiet-button" onClick={() => { if (!navigator.clipboard) { setActionError('Copy is unavailable here. Select your words and copy them manually.'); return; } void navigator.clipboard.writeText(session.text).then(() => setCopied(true)).catch(() => setActionError('Copy was blocked. Select your words and copy them manually.')); }}>{t("Copy your words")}</button><button className="quiet-button" onClick={() => setReopen(true)}>{t("Reopen diary")}</button></div>{copied && <p>{t("Copied.")}</p>}</div>}
    </>}
    {impact && <ConfirmDialog returnFocus={saveButton} title={t("Save changes and update your book?")} confirmLabel={t("Save and remove chapters")} busy={session.saving} onCancel={()=>setImpact(null)} onConfirm={()=>void save(impact)}><CorrectionImpact impact={impact} localDate={session.entry.localDate}/>{(session.error || actionError) && <p className="form-error" role="alert">{t(actionError || session.error || "")}</p>}</ConfirmDialog>}
    {reopen && <ConfirmDialog title={t("Reopen this diary?")} confirmLabel={t("Discard and reopen")} onCancel={() => setReopen(false)} onConfirm={() => { void refresh().then(() => { sessions.delete(key); window.location.reload(); }).catch(() => { setReopen(false); setActionError('Your diary could not be reopened. Your words are still here.'); }); }}><p>{t("Unsaved words on this page will be discarded. Copy anything you want to keep before reopening. Your last saved original stays intact.")}</p></ConfirmDialog>}
  </section>;
}
