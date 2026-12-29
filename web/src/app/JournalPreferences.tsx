import { useInterfaceLanguage } from './InterfaceLanguage';
import { useEffect, useRef, useState } from 'react';
import type { BookArtworkId } from '../domain/preferences';
import { bookArtwork } from '../book/artwork';
import { useWorkspace } from './WorkspaceContext';

export function JournalPreferences() {
  const { t } = useInterfaceLanguage();
  const { diary, repository, setDiary } = useWorkspace();
  const [artwork, setArtwork] = useState<BookArtworkId>(diary?.bookArtwork ?? 'doors');
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const changed = artwork !== (diary?.bookArtwork ?? 'doors');
  async function save() {
    if (!diary || busy) return; setBusy(true); setError(''); setMessage('');
    try { const next = await repository.setPreferences(diary.diaryId, { bookArtwork: artwork }); if (!active.current) return; setDiary(next); setMessage('Preferences saved in this browser.'); }
    catch { if (!active.current) return; setError('Preferences could not be saved. Your writing and book are still here.'); }
    finally { if (active.current) setBusy(false); }
  }
  return <section className="settings-section journal-preferences" aria-labelledby="artwork-settings-title">
    <h2 id="artwork-settings-title">{t("Book illustrations")}</h2>
    <fieldset className="artwork-options"><legend className="sr-only">{t("Book artwork")}</legend>{(Object.entries(bookArtwork) as [BookArtworkId, typeof bookArtwork.doors][]).map(([id, item]) => <label key={id}><img src={item.src} alt="" width="180" height="120" loading="lazy"/><span><input type="radio" name="book-artwork" value={id} checked={artwork === id} disabled={busy || !diary} onChange={() => setArtwork(id)}/>{t(item.label)}</span></label>)}</fieldset>
    <p className="field-help">{t("Included artwork sets the atmosphere of your cover and chapters. It comes from this app’s approved illustrations and is not generated from your private entries. Choosing artwork uses no credits.")}</p>
    <button className="button" disabled={busy || !diary || !changed} onClick={() => void save()}>{busy ? t("Saving preferences…") : t("Save preferences")}</button>
    {message && <p role="status" className="field-help">{t(message)}</p>}{error && <p role="alert" className="form-error">{t(error)}</p>}
  </section>;
}
