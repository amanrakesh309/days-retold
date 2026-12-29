import { useInterfaceLanguage } from '../../app/InterfaceLanguage';
import { htmlLanguage, languageNames } from '../../../../contracts/languages';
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
  const { t } = useInterfaceLanguage();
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
  const language = htmlLanguage(initial.translation.language);
  return <section className="translation-editor" aria-label={t("Edit saved translation")}>
    <button className="quiet-button translation-back" disabled={busy} onClick={onCancel}>{t("← Back to story")}</button>
    {initial.sourceTitle && <p className="translation-source-title">{initial.sourceTitle}</p>}
    <h1>{t("Edit saved translation")}</h1>
    <p className="field-help">{t("Changes save only in this browser and use no credits. Your original and source story stay unchanged. The provider’s translation is kept for reference.")}</p>
    <div className="translation-review-grid">
      <section aria-label={t("Source story")}><h3>{t("Source story")}</h3>{initial.sourceTitle && <p lang={initial.sourceLanguage}><strong>{initial.sourceTitle}</strong></p>}<Passage text={initial.source} language={initial.sourceLanguage}/></section>
      <section aria-label={t("Translation preview")}><h3>{t("Translation preview")}</h3>{title && <p lang={language}><strong>{title}</strong></p>}<Passage text={text} language={language}/></section>
    </div>
    <label className="field-label" htmlFor="local-translation-title">{t("Translated title")}</label>
    <input id="local-translation-title" lang={language} value={title} disabled={busy} onChange={event => setTitle(event.target.value)} maxLength={240}/>
    <label className="field-label" htmlFor="local-translation">{t(languageNames[initial.translation.language])}{t(" translation")}</label>
    <textarea id="local-translation" ref={field} lang={language} value={text} disabled={busy} onChange={event => setText(event.target.value)} rows={4}/>
    <p className="field-help">{[...text].length}{t(" / 4000 characters")}</p>
    {initial.translation.editedLocally && initial.translation.providerText && <details><summary>{t("Original provider translation")}</summary>{initial.translation.providerTitle && <p lang={language}><strong>{initial.translation.providerTitle}</strong></p>}<Passage text={initial.translation.providerText} language={language}/></details>}
    {initial.translation.previousText && <details><summary>{t("Previous saved translation")}</summary>{initial.translation.previousTitle && <p lang={htmlLanguage(initial.translation.previousLanguage ?? initial.translation.language)}><strong>{initial.translation.previousTitle}</strong></p>}<Passage text={initial.translation.previousText} language={htmlLanguage(initial.translation.previousLanguage ?? initial.translation.language)}/></details>}
    {error && <p className="form-error" role="alert">{t(error)}</p>}
    <div className="reading-actions"><button className="button" disabled={busy || !text.trim() || [...text].length > 4000 || titleInvalid || text === initial.translation.text && title === (initial.translation.title ?? '')} onClick={() => void save()}>{busy ? t("Saving changes…") : t("Save local changes")}</button><button className="quiet-button" disabled={busy} onClick={onCancel}>{t("Cancel")}</button></div>
  </section>;
}
