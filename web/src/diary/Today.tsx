import { useEffect, useReducer, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useWorkspace } from '../app/WorkspaceContext';
import type { Entry } from '../storage';
import { EntryEditor } from './EntryEditor';
import { DiaryDate, localDate } from './DiaryDate';
import { WorldSetup } from './WorldSetup';
import { DIARY_TEXT_LIMIT, textLength } from '../domain/input-limits';
import { GrowingTextarea } from '../components/GrowingTextarea';
import { JourneyArtwork } from '../components/JourneyArtwork';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useLibrary } from '../app/useLibrary';
import { useDiaryPages } from '../app/useDiaryPages';
import { DateRail } from './DateRail';

export function Today() {
  const { diary, repository, unavailable, volatileText, setVolatileText, refresh, sessions, setDiary, path } = useWorkspace();
  const { t, locale } = useInterfaceLanguage(); const { library } = useLibrary();
  const diaryPages = useDiaryPages();
  const location = useLocation(), navigate = useNavigate(); const query = new URLSearchParams(location.search);
  const savedRequest = query.get('entry'), draftRequest = query.get('draft');
  const requested = savedRequest ?? draftRequest, directStart = query.get('start') === 'writing';
  const selectionKey = `${diary?.diaryId}:${requested ? `${savedRequest ? 'entry' : 'draft'}:${requested}` : 'current'}`;
  const [loaded, setLoaded] = useState<{ key: string; entry: Entry } | null>(null);
  const entry = loaded?.key === selectionKey ? loaded.entry : null;
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [, updatePage] = useReducer(value => value + 1, 0);
  const [turning, setTurning] = useState(false), [pageActivity, setPageActivity] = useState(false);
  const [pageError, setPageError] = useState('');
  const turningRef = useRef(false), currentSelection = useRef(selectionKey);
  currentSelection.current = selectionKey;
  useEffect(() => { currentSelection.current = selectionKey; return () => { currentSelection.current = ''; }; }, [selectionKey]);
  useEffect(() => {
    setPageError(''); setPageActivity(false);
    if (entry) return sessions.get(`${entry.diaryId}:${entry.entryId}`)?.subscribe(updatePage);
  }, [entry?.entryId, sessions]);
  useEffect(() => {
    if (!diary) return;
    let active = true;
    setError(false); setMissing(false);
    if (!diary.setupComplete) {
      if (directStart) void repository.completeSetup(diary.diaryId, '').then(value => { if (active) setDiary(value); }).catch(async () => { const current = await repository.getDiary(diary.diaryId).catch(() => undefined); if (active) { if (current?.setupComplete) setDiary(current); else setError(true); } });
      return () => { active = false; };
    }
    if (requested) {
      void repository.getEntry(diary.diaryId, requested).then(value => { if (active) { if (value && (!savedRequest || value.originalText !== null)) setLoaded({ key: selectionKey, entry: value }); else setMissing(true); } }).catch(() => { if (active) setError(true); });
      return () => { active = false; };
    }
    repository.getTodayDraft(diary.diaryId, localDate()).then(async value => {
      if (!active) return;
      const earlierText = sessions.get(`${value.diaryId}:${value.entryId}`)?.text ?? value.draftText;
      if (volatileText && earlierText && earlierText !== volatileText) {
        value = await repository.createDraft(diary.diaryId, localDate());
      }
      if (active) { setLoaded({ key: selectionKey, entry: value }); setError(false); }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [diary?.diaryId, diary?.setupComplete, repository, attempt, requested, savedRequest, directStart]);
  const session = entry ? sessions.get(`${entry.diaryId}:${entry.entryId}`) : undefined;
  const visiblePages = (pages: Entry[]) => pages.filter(item => item.originalText !== null || item.draftText?.trim() || item.entryId === entry?.entryId);
  const pages = visiblePages(diaryPages.pages);
  const pageIndex = pages.findIndex(item => item.entryId === entry?.entryId);
  async function turn(direction: 'previous' | 'next' | 'new' | 'date', targetId?: string) {
    if (!diary || !entry || turningRef.current || pageActivity) return;
    const currentSession = sessions.get(`${entry.diaryId}:${entry.entryId}`);
    if (currentSession?.saving) return;
    const key = selectionKey;
    const active = () => currentSelection.current === key;
    turningRef.current = true; setTurning(true); setPageError('');
    try {
      if (!currentSession || !await currentSession.flushDraft()) throw new Error('Draft not preserved');
      if (!active()) return;
      const all = await repository.getDiaryPages(diary.diaryId);
      if (!active()) return;
      const ordered = visiblePages(all), index = ordered.findIndex(item => item.entryId === entry.entryId);
      if (index < 0) throw new Error('Page removed');
      let target = direction === 'date' ? all.find(item => item.entryId === targetId && item.originalText !== null) : direction === 'new' ? undefined : ordered[index + (direction === 'previous' ? -1 : 1)];
      if (direction === 'date' && !target) throw new Error('Page removed');
      if (!target && direction === 'new') {
        target = all.find(item => item.entryId !== entry.entryId && item.localDate === localDate() && item.originalText === null && !item.draftText?.trim());
        target ??= await repository.createDraft(diary.diaryId, localDate());
      }
      if (!target || !active() || target.entryId === entry.entryId) return;
      const destination = new URL(path('/today'), 'http://diary.local');
      destination.searchParams.set(target.originalText === null ? 'draft' : 'entry', target.entryId);
      navigate(destination.pathname + destination.search, { state: { diaryTurn: true } });
    } catch {
      if (active()) setPageError('The page could not be turned. Your words are still here. Retry when your draft is saved.');
    } finally {
      turningRef.current = false;
      if (currentSelection.current) setTurning(false);
    }
  }
  if (requested && (missing || error || unavailable)) return <section className="page-content"><h1>{t('That entry is no longer available.')}</h1><p className="field-help">{t('Your saved entries remain in Diary.')}</p><Link className="text-link" to={path('/diary')}>{t('Open Diary')}</Link></section>;
  if (unavailable || error) return <div className="page-content today-page"><DiaryDate/><h1>{t("What stayed with you today?")}</h1><p className="form-error" role="alert">{t("Storage is unavailable. Your words are only on this page.")}</p><label className="sr-only" htmlFor="volatile-entry">{t("What stayed with you today?")}</label><GrowingTextarea id="volatile-entry" className="diary-writing compact-writing" value={volatileText} onChange={event => setVolatileText(event.target.value)} rows={3}/><p className="field-help">{textLength(volatileText).toLocaleString('en-IN')}{t(" / 2,000 characters. Your words remain on this page.")}</p><div className="editor-actions"><button className="quiet-button" onClick={() => { void refresh().then(() => { setError(false); setAttempt(value => value + 1); }).catch(() => undefined); }}>{t("Retry storage")}</button><button className="button" disabled={!volatileText.trim() || textLength(volatileText) > DIARY_TEXT_LIMIT} onClick={() => setError(true)}>{t("Save entry")}</button></div><Link className="text-link" to="/sample">{t("Try a sample")}</Link></div>;
  if (!diary?.setupComplete) return directStart ? <section className="page-content"><p role="status">{t('Opening your page…')}</p></section> : <WorldSetup/>;
  const pageBusy = turning || pageActivity || session?.saving || diaryPages.loading || diaryPages.error || !entry;
  return <div className="page-content today-page writing-page"><div className="writing-workspace"><div className="writing-spread"><span className="writing-binding" aria-hidden="true"><span className="binding-spine"/>{Array.from({ length: 6 }, (_, index) => <span className="binding-ring" key={index}><i/></span>)}</span>
    <section className="writing-left" aria-label={t('Your diary page')}><div className="writing-left-date"><span>{new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(new Date(`${entry?.localDate ?? localDate()}T12:00:00`))}</span><time dateTime={entry?.localDate ?? localDate()}>{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${entry?.localDate ?? localDate()}T12:00:00`))}</time></div><JourneyArtwork kind="door" className="writing-page-illustration"/>
    </section>
    <div className="writing-content">{entry ? <EntryEditor key={entry.entryId} entry={entry} showDate={false} onSaved={saved => { if (saved.diaryId === diary.diaryId && saved.entryId === entry.entryId) { setLoaded({ key: `${diary.diaryId}:entry:${saved.entryId}`, entry: saved }); navigate(path('/today', saved.entryId), { replace: true, state: { returnFocus: `saved-entry-${saved.entryId}` } }); } }} onNew={() => void turn('new')} newDisabled={pageBusy} pageTurning={turning} focusOnOpen={Boolean(location.state?.diaryTurn)} onPageActivity={setPageActivity}/> : <p className="opening-note" role="status">{t('Opening your page…')}</p>}</div>
    <nav className="diary-pagination" aria-label={t('Diary pages')} aria-busy={turning}>
      <button className="quiet-button" data-action-hint="previous-page" disabled={pageBusy || pageIndex <= 0} onClick={() => void turn('previous')}><span aria-hidden="true">←</span> {t('Previous')}</button>
      <span className="diary-page-number" aria-label={t('Page {number} of {count}', { number: pageIndex + 1, count: pages.length })}>{pageIndex < 0 ? '—' : `${(pageIndex + 1).toLocaleString(locale)} / ${pages.length.toLocaleString(locale)}`}</span>
      <button className="quiet-button" data-action-hint="next-page" disabled={pageBusy || pageIndex < 0 || pageIndex >= pages.length - 1} onClick={() => void turn('next')}>{t('Next')} <span aria-hidden="true">→</span></button>
    </nav>
    {pageActivity && <p className="diary-page-note" role="status">{t('Finish or discard the recording before turning the page.')}</p>}
    {(pageError || diaryPages.error) && <p className="diary-page-error form-error" role="alert">{t(pageError || 'The diary pages could not be loaded. Your words are still here.')}</p>}
  </div><DateRail entries={library?.entries ?? []} selected={entry} disabled={Boolean(pageBusy)} onSelect={id => void turn('date', id)}/></div></div>;
}
