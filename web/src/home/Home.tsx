import { Link } from 'react-router-dom';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useLibrary } from '../app/useLibrary';
import { writingPath } from '../app/writing-path';
import { JourneyArtwork } from '../components/JourneyArtwork';
import { Calendar } from './Calendar';
import { LegacyDiaryNotice } from '../accounts/LegacyDiaryNotice';

export function Home() {
  const { diary, path } = useWorkspace(); const { t, locale } = useInterfaceLanguage(); const { library, error, loading } = useLibrary();
  const entries = library?.entries ?? [];
  return <section className="page-content home-page">
    <LegacyDiaryNotice/>
    <header className="home-heading"><div><p className="eyebrow">{new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</p><h1>{t('Your days, kept close.')}</h1><p className="intro">{t('A place for the days you want to keep.')}</p><Link className="button" to={writingPath(path('/today'), Boolean(diary?.setupComplete))}>{t('Open today’s diary')}</Link></div><JourneyArtwork kind="door" className="home-door"/></header>
    <div className="home-columns"><Calendar entries={entries} busy={loading}/><section className="recent-pages" aria-label={t('Recent pages')}><div className="section-heading"><h2>{t('Recent pages')}</h2><Link className="text-link" to={path('/files')}>{t('View all files')}</Link></div>
      {error ? <p role="alert" className="form-error">{t('Your files could not be opened. Your writing is unchanged.')}</p> : loading ? <p role="status">{t('Opening your files…')}</p> : entries.length ? <ul>{entries.slice(0, 3).map(entry => <li key={entry.entryId}><Link to={path('/today', entry.entryId)}><time dateTime={entry.localDate}>{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(`${entry.localDate}T12:00:00`))}</time><strong>{entry.originalText?.split('\n').find(line => line.trim())?.slice(0, 90)}</strong><span aria-hidden="true">↗</span></Link></li>)}</ul> : <div className="home-empty"><JourneyArtwork kind="book" className="home-empty-art"/><h3>{t('No entries yet')}</h3><p>{t('Your first saved page will appear here.')}</p></div>}
      {library && <div className="home-counts"><Link to={`${path('/files')}${path('/files').includes('?') ? '&' : '?'}type=entry`}><strong>{library.entries.length}</strong><span>{t('Diary entries')}</span></Link><Link to={`${path('/files')}${path('/files').includes('?') ? '&' : '?'}type=story`}><strong>{library.takes.length}</strong><span>{t('Stories')}</span></Link><Link to={path('/book')}><strong>{library.chapters.length ? 1 : 0}</strong><span>{t('Books')}</span></Link></div>}
    </section></div>
  </section>;
}
