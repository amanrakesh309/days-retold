import { useEffect, useId, useRef, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import type { BookArtworkId } from '../domain/preferences';
import { Icon } from '../components/Icon';
import { JourneyArtwork } from '../components/JourneyArtwork';
import { cardArtwork, cardExcerpt } from './card-content';
import type { LibraryFile } from './library';

export function FilePreview({ file, artwork, onClose, origin, fallback, parentLocked }: {
  file?: LibraryFile; artwork?: BookArtworkId; onClose(): void; origin: RefObject<HTMLElement | null>; fallback: RefObject<HTMLElement | null>; parentLocked: boolean;
}) {
  const { t, locale } = useInterfaceLanguage(); const id = useId(); const panel = useRef<HTMLElement>(null); const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const target = origin.current;
    const alternative = parentLocked ? panel.current?.closest('.files-page')?.querySelector<HTMLElement>('.file-tools-close') : fallback.current;
    const overflow = document.body.style.overflow;
    if (!parentLocked) document.body.style.overflow = 'hidden';
    close.current?.focus({ preventScroll: true });
    return () => {
      if (!parentLocked) document.body.style.overflow = overflow;
      if (target?.isConnected) target.focus({ preventScroll: true }); else if (alternative?.isConnected) alternative.focus({ preventScroll: true });
    };
  }, []);
  return <div className="file-peek-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <aside className="file-peek" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} ref={panel} onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key === 'Tab') {
        const controls = panel.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)');
        if (!controls?.length) return;
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls[controls.length - 1].focus(); }
        else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) { event.preventDefault(); controls[0].focus(); }
      }
    }}>
      <header className="file-peek-heading"><p className="eyebrow">{t('Quick preview')}</p><button className="quiet-button" ref={close} aria-label={t('Close preview')} data-action-hint="close-file-preview" onClick={onClose}>{t('Close')}<Icon name="close"/></button></header>
      {file ? <><div className="file-peek-content"><div className="file-peek-intro"><div><p className="note-label">{t(file.kind === 'entry' ? 'Diary entries' : file.kind === 'book' ? 'Book overview' : file.style === 'comedy' ? 'Dry comedy' : 'Fantasy')}</p><h2 id={`${id}-title`}>{file.kind === 'entry' ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${file.date}T12:00:00`)) : file.title}</h2></div><JourneyArtwork kind={cardArtwork(file, artwork)} className="file-peek-art"/></div><p className="file-peek-prose">{file.kind === 'entry' ? file.preview : cardExcerpt(file)}</p>
        {file.chapters && <nav className="file-peek-chapters" aria-label={t('Chapters')}><ol>{file.chapters.map(chapter => <li key={chapter.number}><Link className="text-link" to={chapter.href}><span>{t('Chapter {number}', { number: chapter.number })}</span>{chapter.title}<span aria-hidden="true">↗</span></Link></li>)}</ol></nav>}
      </div><footer className="file-peek-footer"><Link className="button" data-action-hint="open-preview-file" to={file.href}>{t(file.kind === 'entry' ? 'Open entry' : file.kind === 'book' ? 'Open book' : 'Read story')}</Link></footer></> : <div className="file-peek-content"><h2 id={`${id}-title`}>{t('This file is no longer available.')}</h2><p className="field-help" role="status">{t('Return to All files to choose another saved page.')}</p></div>}
    </aside>
  </div>;
}
