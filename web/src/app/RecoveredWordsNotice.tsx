import { useInterfaceLanguage } from './InterfaceLanguage';
import { useState } from 'react';
import { useWorkspace } from './WorkspaceContext';

export function RecoveredWordsNotice() {
  const { t } = useInterfaceLanguage();
  const { orphanedBuffer, discardOrphanedBuffer } = useWorkspace();
  const [copied, setCopied] = useState(false);
  const [showWords, setShowWords] = useState(false);
  if (!orphanedBuffer) return null;
  async function copy() {
    if (!orphanedBuffer) return;
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(orphanedBuffer.text); setCopied(true);
    } catch { setShowWords(true); }
  }
  return <aside className="recovered-words" aria-label={t("Earlier unsaved words")}>
    <p>{t("Earlier unsaved words belong to a diary that was reset. They have not been added to this diary.")}</p>
    <div className="inline-actions"><button className="quiet-button" onClick={() => void copy()}>{t("Copy earlier words")}</button><button className="quiet-button" onClick={discardOrphanedBuffer}>{t("Discard earlier words")}</button></div>
    {copied && <p role="status">{t("Earlier words copied. You choose whether to keep them elsewhere.")}</p>}
    {showWords && <label>{t("Copy these words manually")}<textarea readOnly value={orphanedBuffer.text} rows={3}/></label>}
  </aside>;
}
