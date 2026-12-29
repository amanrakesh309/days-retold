import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useState } from 'react';
import { useWorkspace } from '../app/WorkspaceContext';
import { WORLD_SETTING_LIMIT, textLength } from '../domain/input-limits';
import { JourneyArtwork } from '../components/JourneyArtwork';

export function WorldSetup() {
  const { t } = useInterfaceLanguage();
  const { diary, repository, setDiary } = useWorkspace();
  const [setting, setSetting] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function complete(value: string) {
    if (!diary || busy) return;
    setBusy(true); setError('');
    try { setDiary(await repository.completeSetup(diary.diaryId, value)); }
    catch { setError('Your world hasn’t been saved. Your words are still here. Please try again.'); }
    finally { setBusy(false); }
  }
  return <section className="page-content world-setup">
    <div className="world-setup-layout"><div className="world-setup-content">
    <p className="eyebrow">{t("THE FIRST PAGE")}</p>
    <h1>{t("What kind of world would you like your story to unfold in?")}</h1>
    <p className="intro">{t("A few words are enough. You can also begin with ours.")}</p>
    <label className="field-label" htmlFor="world-setting">{t("World setting ")}<span aria-hidden="true">{t("Optional")}</span></label>
    <textarea id="world-setting" className="world-field" value={setting} onChange={event => setSetting(event.target.value)} placeholder={t("A floating city where letters travel by kite.")} rows={3} disabled={busy} aria-describedby="setting-help setting-length" aria-invalid={textLength(setting) > WORLD_SETTING_LIMIT || undefined}/>
    <p id="setting-help" className="field-help">{t("Up to 500 characters. This stays in your browser; choosing a world creates no story.")}</p>
    <p id="setting-length" className="field-help">{textLength(setting).toLocaleString('en-IN')}{t(" / 500 characters")}</p>
    {textLength(setting) > WORLD_SETTING_LIMIT && <p className="form-error" role="alert">{t("Keep your world within 500 characters.")}</p>}
    {error && <p className="form-error" role="alert">{t(error)}</p>}
    <div className="setup-actions"><button className="button" disabled={busy || textLength(setting) > WORLD_SETTING_LIMIT} onClick={() => void complete(setting)}>{busy ? t("Saving your world…") : t("Use my world")}</button><button className="quiet-button" disabled={busy} onClick={() => void complete('')}>{t("Skip and start writing")}</button></div>
    <p className="default-world">{t("Skip to begin in ")}<strong>{t("The City of Doors")}</strong>{t(", where hidden doors appear at dusk.")}</p>
    </div><JourneyArtwork kind="kites" className="world-setup-art"/></div>
  </section>;
}
