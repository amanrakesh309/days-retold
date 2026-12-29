import { useInterfaceLanguage } from '../app/InterfaceLanguage';

export function EntryProgress({ saved, pending, error, dirty, hasText, voiceNote = false }: {
  saved: boolean; pending: boolean; error: boolean; dirty: boolean; hasText: boolean; voiceNote?: boolean;
}) {
  const { t } = useInterfaceLanguage();
  const draftKept = hasText && !pending && !error && !dirty;
  return <div className="entry-progress" aria-label={t('Entry progress')}>
    <ol><li aria-current={!saved ? 'step' : undefined} data-complete={saved || draftKept}><span aria-hidden="true"/>{t('Draft')}<small>{t('Auto-save')}</small></li><li aria-current={saved ? 'step' : undefined} data-complete={saved}><span aria-hidden="true"/>{t('In Diary')}</li></ol>
    {!saved && <p role="status">{pending ? t('Saving draft…') : error ? t('Draft not saved') : voiceNote ? t('Finish or discard the voice note before saving.') : draftKept ? t('Draft saved') : t('Autosaves as you write')}</p>}
  </div>;
}
