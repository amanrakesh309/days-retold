import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import type { Language } from '../../../contracts/api';
import { languageNames } from '../../../contracts/languages';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { Icon } from '../components/Icon';
import type { FileFilters } from './library';

export type FileTool = 'search' | 'filters' | 'sort';
export const fileTools = [
  { id: 'search', label: 'Search files', tab: 'Search', icon: 'search' },
  { id: 'filters', label: 'Filter files', tab: 'Filters', icon: 'filter' },
  { id: 'sort', label: 'Sort files', tab: 'Sort', icon: 'sort' },
] as const;

export function FileToolsDialog({ tool, onToolChange, filters, onFilter, kind, languages, count, results, active, onClose, returnFocus, inactive = false }: {
  inactive?: boolean; tool: FileTool; onToolChange(tool: FileTool): void; filters: FileFilters; onFilter(patch: Partial<FileFilters>): void;
  kind: string; languages: Language[]; count: string; results: ReactNode; active: boolean; onClose(): void; returnFocus: RefObject<HTMLElement | null>;
}) {
  const { t } = useInterfaceLanguage(); const id = useId();
  const search = useRef<HTMLInputElement>(null); const view = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null); const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = fileTools.find(item => item.id === tool)!;
  useEffect(() => {
    const origin = returnFocus.current, overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLElement>('[data-initial-focus]')?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = overflow; if (origin?.isConnected) origin.focus({ preventScroll: true }); };
  }, []);
  return <div className="file-tools-backdrop" inert={inactive} aria-hidden={inactive ? true : undefined}>
    <div ref={panel} className="file-tools-dialog" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key === 'Tab') {
        const controls = panel.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled):not([tabindex="-1"]),input:not(:disabled),select:not(:disabled)');
        if (!controls?.length) return;
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls[controls.length - 1].focus(); }
        else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) { event.preventDefault(); controls[0].focus(); }
      }
    }}>
      <header className="file-tools-heading"><div><p className="eyebrow">{t('All files')}</p><h2 id={`${id}-title`}>{t(current.label)}</h2></div><button className="quiet-button file-tools-close" aria-label={t('Close file tools')} data-action-hint="close-file-tools" onClick={onClose}><span>{t('Close')}</span><Icon name="close"/></button></header>
      <div className="file-tools-tabs" role="tablist" aria-label={t('File tools')}>{fileTools.map((item, index) => <button key={item.id} ref={node => { tabs.current[index] = node; }} role="tab" id={`${id}-${item.id}`} aria-controls={`${id}-panel`} aria-selected={tool === item.id} tabIndex={tool === item.id ? 0 : -1} onClick={() => onToolChange(item.id)} onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (index + (event.key === 'ArrowRight' ? 1 : -1) + 3) % 3;
        onToolChange(fileTools[next].id); tabs.current[next]?.focus();
      }}><Icon name={item.icon}/>{t(item.tab)}</button>)}</div>
      <div className={`file-tools-content file-tools-content--${tool}`} id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tool}`}>
        {tool === 'search' && <><form className="file-search-form" onSubmit={event => { event.preventDefault(); onClose(); }}><label className="file-search-field"><Icon name="search"/><span className="sr-only">{t('Search your files')}</span><input ref={search} data-initial-focus type="search" value={filters.query} placeholder={t('Search titles or words')} onChange={event => onFilter({ query: event.target.value })}/></label>{filters.query && <button type="button" className="file-tool-button file-search-clear" aria-label={t('Clear search')} onClick={() => { onFilter({ query: '' }); search.current?.focus(); }}><Icon name="close"/></button>}</form><div className="file-search-results">{results}</div></>}
        {tool === 'filters' && <div className="file-filter-fields"><label>{t('From date')}<input data-initial-focus type="date" value={filters.from} max={filters.to || undefined} onChange={event => onFilter({ from: event.target.value })}/></label><label>{t('To date')}<input type="date" value={filters.to} min={filters.from || undefined} onChange={event => onFilter({ to: event.target.value })}/></label>
          {(!kind || kind === 'story') && <label>{t('Story style')}<select value={filters.style} onChange={event => onFilter({ style: event.target.value })}><option value="">{t('All styles')}</option><option value="fantasy">{t('Fantasy')}</option><option value="comedy">{t('Dry comedy')}</option></select></label>}
          {kind !== 'entry' && <label>{t('Saved language')}<select value={filters.language} onChange={event => onFilter({ language: event.target.value })}><option value="">{t('All languages')}</option>{languages.map(language => <option key={language} value={language}>{t(languageNames[language])}</option>)}</select></label>}
        </div>}
        {tool === 'sort' && <fieldset className="file-sort-options"><legend className="sr-only">{t('Sort files')}</legend>{[['newest','Newest first'],['oldest','Oldest first']].map(([value,label]) => <label key={value}><input data-initial-focus={filters.order === value ? '' : undefined} type="radio" name={`${id}-order`} value={value} checked={filters.order === value} onChange={() => onFilter({ order: value as FileFilters['order'] })}/><span>{t(label)}</span><Icon name="sort"/></label>)}</fieldset>}
        {tool !== 'search' && <div className="file-tools-preview">{results}</div>}
      </div>
      <footer className="file-tools-footer"><p role="status">{count}</p><div>{active && <button className="quiet-button" onClick={() => { onFilter({ query: '', from: '', to: '', style: '', language: '', order: 'newest' }); view.current?.focus(); }}>{t('Clear filters')}</button>}<button ref={view} className="button" data-action-hint="view-file-results" onClick={onClose}>{t('View results')}</button></div></footer>
    </div>
  </div>;
}
