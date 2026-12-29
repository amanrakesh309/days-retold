import { Link } from 'react-router-dom';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import type { BookArtworkId } from '../domain/preferences';
import { Icon } from '../components/Icon';
import { JourneyArtwork } from '../components/JourneyArtwork';
import { cardArtwork, cardExcerpt } from './card-content';
import type { LibraryFile } from './library';

export type FileView = 'gallery' | 'list';
export function FileResults({ files, hasFiles, view = 'gallery', artwork, onPreview }: {
  files: LibraryFile[]; hasFiles: boolean; view?: FileView; artwork?: BookArtworkId;
  onPreview(file: LibraryFile, origin: HTMLElement): void;
}) {
  const { t, locale } = useInterfaceLanguage();
  return files.length ? <ul className={`file-results file-results--${view}`}>{files.map(file => {
    const excerpt = cardExcerpt(file);
    return <li key={file.key}><article className={`file-record file-record--${file.kind}`}>
      <Link to={file.href} className={`file-card file-card--${file.kind}`}><p className="file-kind"><span><Icon name={file.kind === 'entry' ? 'diary' : file.kind === 'story' ? 'pen' : 'book'}/>{t(file.kind === 'entry' ? 'Diary entries' : file.kind === 'story' ? file.style === 'comedy' ? 'Dry comedy' : 'Fantasy' : 'Books')}</span><time dateTime={file.date}>{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${file.date}T12:00:00`))}</time></p><div className="file-card-copy"><h2>{file.title || t('Untitled entry')}</h2>{excerpt && <p className="file-preview">{excerpt}</p>}</div><JourneyArtwork kind={cardArtwork(file, artwork)} className="file-card-art"/><span className="file-open" aria-hidden="true">↗</span></Link>
      <div className="file-card-footer"><button className="quiet-button file-quick-preview" aria-label={t('Preview {title}', { title: file.title || t('Untitled entry') })} data-action-hint="preview-file" onClick={event => onPreview(file, event.currentTarget)}><Icon name="eye"/><span className="file-quick-label">{t('Quick preview')}</span></button></div>
    </article></li>;
  })}</ul> : <div className="files-empty"><Icon name="files"/><h2>{t(hasFiles ? 'No files match these filters.' : 'Your first saved page will appear here.')}</h2></div>;
}
