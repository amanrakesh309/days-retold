import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useRef, useState } from 'react';
import { liveQuery } from 'dexie';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useWorkspace } from '../app/WorkspaceContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { CorrectionGuard, Entry } from '../storage';
import { CorrectionImpact } from './CorrectionImpact';
import { DiaryDate } from './DiaryDate';
import { EntryEditor } from './EntryEditor';
import { rememberDiaryPosition } from './story-path';
import { EntryRetellings, TwistEntryLink } from './EntryRetellings';
import { StoryFlow } from './StoryFlow';
import { Icon } from '../components/Icon';
import { DiaryIndex } from './DiaryIndex';
import { diaryDayPath } from './day-path';
import { isDiaryDate, isoDay } from '../domain/calendar';
import quietBook from '../assets/ink/open-journal.png';
import './diary.css';
import './diary-actions.css';
import './diary-week.css';

function DiaryArtwork({ src, className, width, height, loading }: { src: string; className?: string; width: number; height: number; loading?: 'lazy' }) {
  const [unavailable, setUnavailable] = useState(false);
  return <img className={className} src={src} alt="" width={width} height={height} loading={loading} decoding="async" style={unavailable ? { visibility: 'hidden' } : undefined} onError={() => setUnavailable(true)}/>;
}

function DiaryFlourish() {
  return <div className="diary-flourish" aria-hidden="true"><span/><Icon name="leaf"/><span/></div>;
}

export function Diary() {
  const { t, locale } = useInterfaceLanguage();
  const { diary, repository, path, sessions, purpose, unavailable } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(location.search);
  const selectedId = query.get('entry'), storyView = query.get('view');
  const requestedDay = query.get('date');
  const dateRequest = requestedDay && isDiaryDate(requestedDay) ? requestedDay : null;
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loadedWorkspace, setLoadedWorkspace] = useState('');
  const [editing, setEditing] = useState(false);
  const [remove, setRemove] = useState<CorrectionGuard|null>(null);
  const action=useRef(0);const mutating=useRef(false);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const entryHeading = useRef<HTMLHeadingElement>(null);
  const handledEntryTurn = useRef('');
  const returningFromEdit = useRef(false);
  const surface = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!diary) return;
    setEntries([]); setLoadedWorkspace(''); setError('');
    const subscription = liveQuery(() => repository.listEntries(diary.diaryId)).subscribe({
      next: value => { setEntries(value); setLoadedWorkspace(diary.diaryId); },
      error: () => setError('Your diary could not be opened. Your saved words have not been changed.'),
    });
    return () => subscription.unsubscribe();
  }, [diary?.diaryId, repository]);
  useEffect(() => { action.current++;mutating.current=false;setEditing(false);setRemove(null);setBusy(false); }, [selectedId, dateRequest, diary?.diaryId]);
  useEffect(() => {
    if (!editing && returningFromEdit.current) {
      editButton.current?.focus({ preventScroll: true });
      returningFromEdit.current = false;
    }
  }, [editing]);
  const visibleEntries = entries.filter(entry => entry.diaryId === diary?.diaryId);
  const directEntry = visibleEntries.find(entry => entry.entryId === selectedId);
  const activeDate = directEntry?.localDate ?? dateRequest ?? visibleEntries[0]?.localDate ?? isoDay();
  const dayEntries = visibleEntries.filter(entry => entry.localDate === activeDate);
  const selected = selectedId ? directEntry : dayEntries[0];
  const entryIndex = dayEntries.findIndex(entry => entry.entryId === selected?.entryId);
  const reading = Boolean(diary && loadedWorkspace === diary.diaryId && !unavailable);
  const indexDisabled = !reading || busy || Boolean(remove);
  function chooseDate(date: string, focusId: string) {
    if (indexDisabled || !isDiaryDate(date)) return;
    const target = visibleEntries.find(entry => entry.localDate === date);
    navigate(diaryDayPath(path('/diary', target?.entryId), date), { state: { returnFocus: focusId } });
  }
  function readEntry(target: Entry | undefined) {
    if (!target || indexDisabled || target.diaryId !== diary?.diaryId) return;
    navigate(diaryDayPath(path('/diary', target.entryId), target.localDate), { state: { returnFocus: 'diary-entry-title', diaryEntryTurn: true } });
  }
  useEffect(() => {
    if (!selected || storyView || editing || !location.state?.diaryEntryTurn) return;
    const turn = `${selected.diaryId}:${location.key}`;
    if (handledEntryTurn.current === turn) return;
    handledEntryTurn.current = turn;
    entryHeading.current?.focus({ preventScroll: true });
    entryHeading.current?.scrollIntoView?.({ block: 'nearest' });
  }, [selected?.entryId, storyView, editing, location.state, location.key]);
  function beginEdit() {
    if (!selected) return;
    const key = `${selected.diaryId}:${selected.entryId}`;
    const previous = sessions.get(key);
    if (previous?.committed && !previous.needsProtection) sessions.delete(key);
    setEditing(true);
  }
  async function beginRemove() {
    if(!selected || mutating.current) return;
    const token=++action.current;mutating.current=true;setBusy(true);setError('');
    try {
      const session=sessions.get(`${selected.diaryId}:${selected.entryId}`);
      const review=session?await session.previewCorrection():await repository.previewCorrection(selected.diaryId,selected.entryId,selected.revision,selected.draftRevision);
      if(action.current===token) setRemove(review);
    } catch {if(action.current===token)setError('The entry could not be reviewed for deletion. Its saved words have not changed. Reopen it before trying again.');}
    finally {if(action.current===token){mutating.current=false;setBusy(false);}}
  }
  async function deleteSelected() {
    if(!selected || !remove || mutating.current || selected.entryId!==remove.entryId) return;
    const review=remove;const token=++action.current;mutating.current=true;setBusy(true);setError('');
    try {
      await repository.deleteEntry(review.diaryId,review.entryId,review.sourceRevision,review.draftRevision,review);
      sessions.delete(`${review.diaryId}:${review.entryId}`);
      if(action.current===token){setEntries(current => current.filter(entry => entry.entryId !== review.entryId || entry.diaryId !== review.diaryId));setRemove(null);navigate(diaryDayPath(path('/diary'), selected.localDate));}
    } catch {
      if(action.current!==token)return;
      setError('The entry or book changed, or storage is unavailable. Review the current impact and confirm again.');
      try {const current=await repository.previewCorrection(review.diaryId,review.entryId,review.sourceRevision,review.draftRevision);if(action.current===token)setRemove(current);}
      catch {if(action.current===token)setRemove(null);}
    } finally {if(action.current===token){mutating.current=false;setBusy(false);}}
  }
  useEffect(() => {
    if (storyView || !selected || !location.state?.returnFocus) return;
    let frame: number | undefined;
    let observer: MutationObserver | undefined;
    const restore = () => {
      const target = document.getElementById(location.state.returnFocus);
      if (!target || !surface.current?.contains(target)) return false;
      observer?.disconnect();
      frame = requestAnimationFrame(() => { target.focus({ preventScroll: true }); window.scrollTo(0, location.state?.returnScroll ?? 0); });
      return true;
    };
    // Saved links appear after the local query completes. Restore once that row exists.
    if (!restore() && surface.current) {
      observer = new MutationObserver(restore);
      observer.observe(surface.current, { childList: true, subtree: true });
    }
    return () => { observer?.disconnect(); if (frame !== undefined) cancelAnimationFrame(frame); };
  }, [selected?.entryId, storyView, location.state]);
  if (selectedId && (storyView === 'review' || storyView === 'story')) return <StoryFlow entryId={selectedId}/>;
  if (editing && selected) return <div className="page-content today-page"><EntryEditor key={selected.entryId} entry={selected} editing onCancel={() => { returningFromEdit.current = true; setEditing(false); }} onSaved={updated => { setEntries(current => current.map(item => item.entryId === updated.entryId && item.diaryId === updated.diaryId ? updated : item)); sessions.delete(`${selected.diaryId}:${selected.entryId}`); returningFromEdit.current = true; setEditing(false); }}/></div>;
  const entryNavigation = dayEntries.length > 1 ? <nav className="day-entry-pagination" aria-label={t('Entries on this date')}>
          <button className="quiet-button" aria-label={t('Previous entry')} disabled={indexDisabled || entryIndex <= 0} onClick={() => readEntry(dayEntries[entryIndex - 1])}><span aria-hidden="true">←</span>{t('Previous')}</button>
          <span aria-label={t('Entry {number} of {count}', { number: entryIndex + 1, count: dayEntries.length })}>{(entryIndex + 1).toLocaleString(locale)} / {dayEntries.length.toLocaleString(locale)}</span>
          <button className="quiet-button" aria-label={t('Next entry')} disabled={indexDisabled || entryIndex < 0 || entryIndex === dayEntries.length - 1} onClick={() => readEntry(dayEntries[entryIndex + 1])}>{t('Next')}<span aria-hidden="true">→</span></button>
        </nav> : undefined;
  return <section ref={surface} className="page-content diary-page">
    <header className="diary-intro"><div><p className="eyebrow">{t("THE WORDS YOU KEEP")}</p><h1>{t("Your days, in your own words.")}</h1><p className="intro">{t("A place for the things you want to remember.")}</p></div><Link className="quiet-button diary-write-action" aria-label={diary?.setupComplete ? t("Write today") : t("Start my diary")} to={path('/today')}><Icon name="plus"/></Link></header>
    {(error || unavailable) && <p className="form-error" role="alert">{error ? t(error) : t("Storage is unavailable. Your saved diary could not be opened.")}</p>}
    <div className="diary-spread">
      <DiaryIndex entries={visibleEntries} date={activeDate} selectedId={selected?.entryId} disabled={indexDisabled} onDate={chooseDate}/>
      {!reading && !error && !unavailable ? <p role="status" className="field-help">{t('Opening your page…')}</p> : selected ? <article className="saved-entry" aria-label={t("Saved original")}>
        <DiaryDate date={selected.localDate}/>
        <div className="saved-entry-heading"><h2 id="diary-entry-title" ref={entryHeading} tabIndex={-1}>{t("Saved entry")}</h2><div className="diary-entry-actions" role="group" aria-label={t("Entry actions")}><button ref={editButton} className="quiet-button" onClick={beginEdit}>{selected.draftText !== null ? t("Resume edit") : t("Edit")}</button><TwistEntryLink entryId={selected.entryId}/><button ref={deleteButton} className="quiet-button danger-link" disabled={busy} onClick={() => void beginRemove()}>{t("Delete")}</button></div></div>
        <p className="note-label">{purpose === 'sample' ? t("FICTIONAL ORIGINAL") : t("YOUR ORIGINAL")}</p><p className="original-prose">{selected.originalText}</p>

        <EntryRetellings entryId={selected.entryId} variant="diary" footerNavigation={entryNavigation}><DiaryFlourish/></EntryRetellings>
        {purpose === 'sample' && <Link id="sample-opener" className="text-link" to={`/sample?entry=${selected.entryId}`} onClick={() => rememberDiaryPosition(path('/diary', selected.entryId))}>{t("Read the prepared sample scene ")}<span aria-hidden="true">→</span></Link>}
      </article> : selectedId ? <p className="empty-description">{t("That entry is no longer here. Choose a saved page from your diary.")}</p>
        : !visibleEntries.length ? <div className="diary-empty"><DiaryArtwork className="diary-empty-illustration" src={quietBook} width={256} height={256}/><p className="empty-description">{t("Your first saved entry will appear here. A draft stays on Today until you choose Save entry.")}</p><Link className="text-link" to={path('/today')}>{t("Open today’s page ")}<span aria-hidden="true">→</span></Link></div>
        : <section className="diary-day-empty"><DiaryDate date={activeDate}/><p className="empty-description">{t('No saved entries on this date.')}</p><DiaryArtwork className="diary-empty-illustration" src={quietBook} width={200} height={180}/></section>}
    </div>
    {remove && selected && <ConfirmDialog returnFocus={deleteButton} title={t("Delete this entry?")} confirmLabel={t("Delete entry")} busy={busy} onCancel={() => setRemove(null)} onConfirm={() => void deleteSelected()}><CorrectionImpact impact={remove} localDate={selected.localDate} deleting/>{error && <p role="alert" className="form-error">{t(error)}</p>}</ConfirmDialog>}
  </section>;
}
