import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useWorkspace } from '../app/WorkspaceContext';
import type { Entry } from '../storage';
import { EntryEditor } from './EntryEditor';
import { DiaryDate, localDate } from './DiaryDate';
import { WorldSetup } from './WorldSetup';
import { LastChapterNote } from '../book/LastChapterNote';
import { GrowingTextarea } from '../components/GrowingTextarea';

export function Today() {
  const { diary, repository, unavailable, volatileText, setVolatileText, refresh, sessions } = useWorkspace();
  const [entry, setEntry] = useState<Entry | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!diary?.setupComplete) return;
    let active = true;
    setEntry(null);
    repository.getTodayDraft(diary.diaryId, localDate()).then(async value => {
      if (!active) return;
      const earlierText = sessions.get(`${value.diaryId}:${value.entryId}`)?.text ?? value.draftText;
      if (volatileText && earlierText && earlierText !== volatileText) {
        value = await repository.createDraft(diary.diaryId, localDate());
      }
      if (active) { setEntry(value); setError(false); }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [diary?.diaryId, diary?.setupComplete, repository, attempt]);
  async function next() {
    if (!diary) return;
    try { setEntry(await repository.createDraft(diary.diaryId, localDate())); } catch { setError(true); }
  }
  if (unavailable || error) return <div className="page-content today-page"><DiaryDate/><h1>What stayed with you today?</h1><p className="form-error" role="alert">Storage is unavailable. Your words are only on this page.</p><label className="sr-only" htmlFor="volatile-entry">What stayed with you today?</label><GrowingTextarea id="volatile-entry" className="diary-writing compact-writing" value={volatileText} onChange={event => setVolatileText(event.target.value)} rows={3}/><div className="editor-actions"><button className="quiet-button" onClick={() => { void refresh().then(() => { setError(false); setAttempt(value => value + 1); }).catch(() => undefined); }}>Retry storage</button><button className="button" onClick={() => setError(true)}>Save entry</button></div><Link className="text-link" to="/sample">Try a sample</Link></div>;
  if (!diary?.setupComplete) return <WorldSetup/>;
  return <div className="page-content today-page"><LastChapterNote/>{entry ? <EntryEditor key={entry.entryId} entry={entry} onNew={() => void next()}/> : <p className="opening-note" role="status">Opening your page…</p>}<details className="world-note"><summary>Story settings</summary><p>{diary.setting}</p></details></div>;
}
