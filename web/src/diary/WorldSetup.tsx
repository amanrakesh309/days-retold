import { useState } from 'react';
import { useWorkspace } from '../app/WorkspaceContext';

export function WorldSetup() {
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
    <p className="eyebrow">THE FIRST PAGE</p>
    <h1>What kind of world would you like your story to unfold in?</h1>
    <p className="intro">A few words are enough. You can also begin with ours.</p>
    <label className="field-label" htmlFor="world-setting">World setting <span aria-hidden="true">Optional</span></label>
    <textarea id="world-setting" className="world-field" value={setting} onChange={event => setSetting(event.target.value)} placeholder="A floating city where letters travel by kite." rows={3} disabled={busy} aria-describedby="setting-help"/>
    <p id="setting-help" className="field-help">Up to 240 characters. This stays in your browser; choosing a world creates no story.</p>
    {Array.from(setting).length > 240 && <p className="form-error" role="alert">Keep your world within 240 characters.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="setup-actions"><button className="button" disabled={busy || Array.from(setting).length > 240} onClick={() => void complete(setting)}>{busy ? 'Saving your world…' : 'Use my world'}</button><button className="quiet-button" disabled={busy} onClick={() => void complete('')}>Skip and start writing</button></div>
    <p className="default-world">Skip to begin in <strong>The City of Doors</strong>, where hidden doors appear at dusk.</p>
  </section>;
}
