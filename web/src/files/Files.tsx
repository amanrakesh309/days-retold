import { useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { writingPath } from '../app/writing-path';
import { useLibrary } from '../app/useLibrary';
import { Icon } from '../components/Icon';
import { emptyFilters, filterLibrary, libraryFiles, type FileFilters } from './library';
import { FilePreview } from './FilePreview';
import { FileResults, type FileView } from './FileResults';
import { FileToolsDialog, fileTools, type FileTool } from './FileToolsDialog';
import './files.css';
import './card-layout.css';

export function Files() {
  const { diary, path } = useWorkspace(); const { t, locale } = useInterfaceLanguage(); const { library, error, loading } = useLibrary();
  const location = useLocation(), navigate = useNavigate(); const [parameters, setParameters] = useSearchParams();
  const kind = ['entry','story','book'].includes(parameters.get('type') ?? '') ? parameters.get('type')! : '';
  const restored = location.state?.libraryFilters;
  const [filters, updateFilters] = useState<FileFilters>(restored?.diaryId === diary?.diaryId ? { ...emptyFilters, ...restored.value } : emptyFilters);
  const savedView = location.state?.libraryView;
  const [view, setView] = useState<FileView>(savedView?.diaryId === diary?.diaryId && savedView.value === 'list' ? 'list' : 'gallery');
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const previewOrigin = useRef<HTMLElement | null>(null), heading = useRef<HTMLHeadingElement>(null);
  const [tool, setTool] = useState<FileTool | null>(null); const origin = useRef<HTMLElement | null>(null); const id = useId();
  function filter(patch: Partial<FileFilters>) {
    const next = { ...filters, ...patch }; updateFilters(next);
    // Private search words stay in browser history state, never in a URL or request.
    navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: { ...location.state, libraryFilters: { diaryId: diary?.diaryId, value: next } } });
  }
  function changeView(value: FileView) {
    setView(value);
    navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: { ...location.state, libraryView: { diaryId: diary?.diaryId, value } } });
  }
  const applied = { ...filters, style: kind === 'entry' || kind === 'book' ? '' : filters.style, language: kind === 'entry' ? '' : filters.language };
  const all = library ? libraryFiles(library, path) : [], visible = filterLibrary(all, kind, applied);
  const active = JSON.stringify(filters) !== JSON.stringify(emptyFilters);
  const filterCount = Number(Boolean(applied.from || applied.to)) + Number(Boolean(applied.style)) + Number(Boolean(applied.language));
  const count = loading ? t('Opening your files…') : t(visible.length === 1 ? '1 file' : '{count} files', { count: visible.length.toLocaleString(locale) });
  const results = error ? <p role="alert" className="form-error">{t('Your files could not be opened. Your writing is unchanged.')}</p> : loading ? <p role="status">{t('Opening your files…')}</p> : <FileResults files={visible} hasFiles={all.length > 0} view={view} artwork={diary?.bookArtwork} onPreview={(file, target) => { previewOrigin.current = target; setPreviewKey(file.key); }}/>;
  const tabs = [['','All files'],['entry','Diary entries'],['story','Stories'],['book','Books']];
  return <section className="page-content files-page"><div className="files-browser" inert={tool !== null || previewKey !== null} aria-hidden={tool || previewKey ? true : undefined}>
    <header className="files-heading"><div><p className="eyebrow">{t('THE WORDS YOU KEEP')}</p><h1 ref={heading} tabIndex={-1}>{t('All files')}</h1></div><Link className="button" to={writingPath(path('/today'), Boolean(diary?.setupComplete))}>{t('Write today')}</Link></header>
    <div className="files-toolbar"><div className="file-tabs" role="group" aria-label={t('File type')}>{tabs.map(([value,label]) => <button key={value} aria-pressed={kind === value} onClick={() => { const next = new URLSearchParams(parameters); if (value) next.set('type',value); else next.delete('type'); setParameters(next, { state: location.state }); }}>{t(label)}<span>{value ? all.filter(file => file.kind === value).length : all.length}</span></button>)}</div>
      <div className="file-tools" role="group" aria-label={t('File tools')}>{fileTools.map(item => {
        const selected = item.id === 'search' ? Boolean(filters.query) : item.id === 'filters' ? filterCount > 0 : filters.order !== 'newest';
        return <button key={item.id} className={`file-tool-button${selected ? ' is-active' : ''}`} aria-label={t(item.label)} aria-haspopup="dialog" aria-expanded={tool === item.id} aria-describedby={`${id}-${item.id}-summary`} data-action-hint={`file-${item.id}`} onClick={event => { origin.current = event.currentTarget; setTool(item.id); }}><Icon name={item.icon}/>{item.id === 'filters' && filterCount > 0 ? <span className="file-tool-badge" aria-hidden="true">{filterCount}</span> : selected ? <span className="file-tool-dot" aria-hidden="true"/> : null}</button>;
      })}</div>
    <div className="file-results-bar"><p role="status">{count}</p><div className="file-views" role="group" aria-label={t('File view')}>{(['gallery','list'] as const).map(value => <button key={value} className="file-view-button" aria-label={t(value === 'gallery' ? 'Gallery view' : 'List view')} aria-pressed={view === value} data-action-hint={`file-${value}`} onClick={() => changeView(value)}><Icon name={value}/></button>)}</div>{active && <button className="quiet-button file-clear" onClick={() => filter(emptyFilters)}>{t('Clear filters')}</button>}</div>
    </div>
    <span className="sr-only" id={`${id}-search-summary`}>{t(filters.query ? 'Search is active' : 'Search is empty')}</span><span className="sr-only" id={`${id}-filters-summary`}>{t('{count} filters active', { count: filterCount })}</span><span className="sr-only" id={`${id}-sort-summary`}>{t(filters.order === 'newest' ? 'Newest first' : 'Oldest first')}</span>
    {!tool && results}
  </div>
    {tool && <FileToolsDialog inactive={previewKey !== null} tool={tool} onToolChange={setTool} filters={filters} onFilter={filter} kind={kind} languages={[...new Set(all.flatMap(file => file.languages))]} count={count} results={results} active={active} onClose={() => setTool(null)} returnFocus={origin}/>}
    {previewKey && <FilePreview file={all.find(file => file.key === previewKey)} artwork={diary?.bookArtwork} onClose={() => setPreviewKey(null)} origin={previewOrigin} fallback={heading} parentLocked={tool !== null}/>}
  </section>;
}
