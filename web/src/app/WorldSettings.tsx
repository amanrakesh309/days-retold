import { useEffect, useRef, useState } from 'react';
import { useWorkspace } from './WorkspaceContext';
import { useInterfaceLanguage } from './InterfaceLanguage';
import { textLength, WORLD_SETTING_LIMIT } from '../domain/input-limits';

export function WorldSettings() {
  const { diary, repository, setDiary } = useWorkspace(); const { t } = useInterfaceLanguage();
  const [editing, setEditing] = useState(false), [value, setValue] = useState(diary?.setting ?? '');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const active = useRef(true); useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  async function save() {
    if (!diary || busy || textLength(value) > WORLD_SETTING_LIMIT) return; setBusy(true); setError('');
    try { const next = await repository.setWorldSetting(diary.diaryId, value, diary.bookRevision); if (active.current) { setDiary(next); setEditing(false); } }
    catch { if (active.current) setError(t('The world could not be saved. Review the current book and try again.')); }
    finally { if (active.current) setBusy(false); }
  }
  return <section className="settings-section" aria-labelledby="settings-world-title"><h2 id="settings-world-title">{t('Your story world')}</h2>{editing ? <><label className="field-label" htmlFor="settings-world">{t('World setting')}</label><textarea id="settings-world" className="world-field" value={value} rows={3} disabled={busy} onChange={event => setValue(event.target.value)} aria-invalid={textLength(value) > WORLD_SETTING_LIMIT || undefined}/><p className="field-help">{textLength(value)} / 500</p><div className="inline-actions"><button className="button" disabled={busy || textLength(value) > WORLD_SETTING_LIMIT} onClick={() => void save()}>{t('Save world')}</button><button className="quiet-button" disabled={busy} onClick={() => setEditing(false)}>{t('Cancel')}</button></div><p className="field-help">{t('Saved chapters stay as they are. New previews use this world.')}</p></> : <><p className="settings-world">{diary?.setting || t('The City of Doors')}</p><button className="quiet-button" onClick={() => { setValue(diary?.setting ?? ''); setEditing(true); }}>{t('Change world')}</button></>}{error && <p role="alert" className="form-error">{t(error)}</p>}</section>;
}
