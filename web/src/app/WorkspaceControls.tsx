import { useInterfaceLanguage } from './InterfaceLanguage';
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useWorkspace } from './WorkspaceContext';
import './WorkspaceControls.css';

export function WorkspaceControls({ placement = 'footer' }: { placement?: 'banner' | 'footer' | 'settings' }) {
  const { t } = useInterfaceLanguage();
  const { diary, purpose, profile, repository, setDiary, sessions, clearVolatileBuffers, path } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const sample = purpose === 'sample';
  async function reset() {
    if (!diary || !profile || busy) return;
    setBusy(true); setError('');
    try {
      const next = await repository.resetWorkspace(profile, purpose, diary.diaryId);
      for (const key of sessions.keys()) if (key.startsWith(`${diary.diaryId}:`)) sessions.delete(key);
      clearVolatileBuffers(); setDiary(next); setConfirm(false); navigate(sample ? '/sample' : '/');
    } catch { setError('This diary could not be cleared. Nothing has been changed. Please reopen it and try again.'); }
    finally { setBusy(false); }
  }
  if (placement === 'banner' && !sample) return null;
  if (placement === 'footer' && (sample || !diary?.setupComplete || pathname === '/settings')) return null;
  return <>
    {placement === 'banner' ? <aside className="sample-workspace"><strong>{t("Fictional sample")}</strong><span>{t("Saved scenes and local sample speech. A separate diary for exploring.")}</span><div><Link className="quiet-button" to="/">{t("Leave sample")}</Link><Link className="quiet-button" to={path('/settings')}>{t("Sample settings")}</Link></div></aside>
      : placement === 'settings' ? <section className="settings-section settings-data" aria-labelledby="settings-data-title"><h2 id="settings-data-title">{t("Data in this browser")}</h2><p className="settings-workspace-label">{sample ? t("Fictional sample diary") : t("Personal diary")}</p><p>{t("Your diary is saved in this browser profile. Anyone using the same profile can see it. Clearing site data or browser storage removes the saved copy.")}</p><p className="field-help">{sample ? t("Reset restores the two prepared fictional chapters. Your personal diary stays untouched.") : t("Clear removes this diary’s world, drafts, entries, stories, translations and saved audio. The fictional sample stays untouched.")}</p><button className="button button--danger" disabled={!diary || busy} onClick={() => setConfirm(true)}>{sample ? t("Reset sample") : t("Clear my diary")}</button><p className="confirmation-note">{t("Local clearing cannot promise deletion of anything already sent to a provider.")}</p>{!diary && <p className="field-help">{t("Local storage is unavailable. Nothing can be cleared here.")}</p>}</section>
      : <div className="diary-privacy"><p>{t("Saved only in this browser. Shared profiles can see this diary.")}</p><Link className="text-link" to={path('/settings')}>{t("Privacy and settings")}</Link></div>}
    {confirm && <ConfirmDialog title={sample ? t("Reset the sample?") : t("Clear this diary?")} confirmLabel={sample ? t("Reset sample") : t("Clear diary")} busy={busy} onCancel={() => setConfirm(false)} onConfirm={() => void reset()}><p className="confirmation-summary">{sample ? t("This removes your changes in the sample and restores the two prepared fictional chapters, originals and translations.") : t("This removes this diary’s world setting, drafts, originals, stories, translations and saved audio from this browser. Setup will return.")}</p><div className="confirmation-kept"><h3>{t("What stays")}</h3><p>{sample ? t("Your personal diary stays untouched.") : t("The sample diary stays untouched.")}</p></div><p className="confirmation-note">{t("This cannot be undone here. It does not promise deletion of material already sent to an external provider.")}</p>{error && <p role="alert" className="form-error">{t(error)}</p>}</ConfirmDialog>}
  </>;
}
