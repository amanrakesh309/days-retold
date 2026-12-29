import { useInterfaceLanguage, type InterfaceLanguage } from '../app/InterfaceLanguage';
import { useWorkspace } from '../app/WorkspaceContext';

export function InterfaceSelector() {
  const { language, change, busy, error, t } = useInterfaceLanguage(); const { diary } = useWorkspace();
  return <div className="interface-selector"><label><span className="sr-only">{t('Interface language')}</span><span className="language-mark" aria-hidden="true">文</span><select aria-label={t('Interface language')} value={language} disabled={!diary || busy} onChange={event => { void change(event.target.value as InterfaceLanguage); }}><option value="en">{t("English")}</option><option value="hi">हिन्दी</option></select></label>{error && <p role="alert" className="interface-error">{t(error)}</p>}</div>;
}
