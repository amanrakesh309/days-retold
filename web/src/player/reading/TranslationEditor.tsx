import { useEffect, useRef, useState } from 'react';
import type { SavedTranslation, TakeGuard, TakeSnapshot } from '../../storage';
import { useWorkspace } from '../../app/WorkspaceContext';
import { splitSentences } from '../../domain/narration/planner';

function Passage({ text, language }: { text: string; language: string }) {
  return <div lang={language}>{splitSentences(text).map((sentence, index) => <p key={index}>{sentence}</p>)}</div>;
}

export function TranslationEditor({ initial, onSaved, onCancel }: {
  initial: { guard: TakeGuard; source: string; sourceTitle?: string; sourceLanguage: string; translation: SavedTranslation };
  onSaved: (take: TakeSnapshot['take']) => void; onCancel: () => void;
}) {
  const { repository } = useWorkspace();
  const [text, setText] = useState(initial.translation.text); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [title, setTitle] = useState(initial.translation.title ?? '');
  const titleInvalid = [...title].length > 240 || Boolean(initial.translation.title && !title.trim());
  const field = useRef<HTMLTextAreaElement>(null); const action = useRef<AbortController | null>(null);
  useEffect(() => { field.current?.focus(); return () => action.current?.abort(); }, []);
  async function save() {
    if (busy || !text.trim() || [...text].length > 4000 || titleInvalid) return;
    const controller = new AbortController(); action.current = controller; setBusy(true); setError('');
    try {
      const updated = await repository.correctTranslation(initial.guard, text, controller.signal, title.trim() ? title : undefined);
      if (!controller.signal.aborted) onSaved(updated);
    } catch {
      if (!controller.signal.aborted) setError('These changes were not saved. The story or translation may have changed, or browser storage is unavailable. Your draft is still here; reopen the saved translation before trying again.');
    } finally { if (!controller.signal.aborted) { action.current = null; setBusy(false); } }
  }
  const language = initial.translation.language === 'hi-IN' ? 'hi' : 'en';
  return <section className="translation-editor" aria-label="Edit saved translation">
    <h2>Edit saved translation</h2>
    <p className="field-help">Changes save only in this browser and use no credits. Your original and source story stay unchanged. The provider’s translation is kept for reference.</p>
    <div className="translation-review-grid">
      <section aria-label="Source story"><h3>Source story</h3>{initial.sourceTitle && <p lang={initial.sourceLanguage}><strong>{initial.sourceTitle}</strong></p>}<Passage text={initial.source} language={initial.sourceLanguage}/></section>
      <section aria-label="Translation preview"><h3>Translation preview</h3>{title && <p lang={language}><strong>{title}</strong></p>}<Passage text={text} language={language}/></section>
    </div>
    <label className="field-label" htmlFor="local-translation-title">Translated title</label>
    <input id="local-translation-title" lang={language} value={title} disabled={busy} onChange={event => setTitle(event.target.value)} maxLength={240}/>
    <label className="field-label" htmlFor="local-translation">{language === 'hi' ? 'Hindi translation' : 'English translation'}</label>
    <textarea id="local-translation" ref={field} lang={language} value={text} disabled={busy} onChange={event => setText(event.target.value)} rows={10}/>
    <p className="field-help">{[...text].length} / 4000 characters</p>
    {initial.translation.editedLocally && initial.translation.providerText && <details><summary>Original provider translation</summary>{initial.translation.providerTitle && <p lang={language}><strong>{initial.translation.providerTitle}</strong></p>}<Passage text={initial.translation.providerText} language={language}/></details>}
    {initial.translation.previousText && <details><summary>Previous saved translation</summary>{initial.translation.previousTitle && <p lang={language}><strong>{initial.translation.previousTitle}</strong></p>}<Passage text={initial.translation.previousText} language={language}/></details>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="reading-actions"><button className="button" disabled={busy || !text.trim() || [...text].length > 4000 || titleInvalid || text === initial.translation.text && title === (initial.translation.title ?? '')} onClick={() => void save()}>{busy ? 'Saving changes…' : 'Save local changes'}</button><button className="quiet-button" disabled={busy} onClick={onCancel}>Cancel</button></div>
  </section>;
}
