import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useInterfaceLanguage } from '../../app/InterfaceLanguage';
import { Icon } from '../../components/Icon';

export function RecordingOptions({ id, anchor, children, onClose }: { id: string; anchor: RefObject<HTMLButtonElement | null>; children: ReactNode; onClose(): void }) {
  const { t } = useInterfaceLanguage(); const panel = useRef<HTMLDivElement>(null); const close = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState({ left: 12, top: 12, width: 360, maxHeight: 500 });
  useLayoutEffect(() => {
    const origin = anchor.current, overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLElement>('select:not(:disabled)')?.focus({ preventScroll: true });
    if (!panel.current?.contains(document.activeElement)) close.current?.focus({ preventScroll: true });
    function place() {
      if (!panel.current || !origin?.isConnected) return;
      const zoom = Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
      const bounds = origin.getBoundingClientRect(), height = panel.current.getBoundingClientRect().height;
      const width = Math.min(360, (innerWidth - 24) / zoom);
      const left = Math.min(Math.max(12, bounds.right - width * zoom), Math.max(12, innerWidth - width * zoom - 12));
      const preferred = bounds.bottom + 8;
      const top = Math.max(12, preferred + height <= innerHeight - 12 ? preferred : bounds.top - height - 8);
      const next = { left: left / zoom, top: Math.min(top, Math.max(12, innerHeight - height - 12)) / zoom, width, maxHeight: (innerHeight - 24) / zoom };
      setPosition(current => Object.keys(next).every(key => current[key as keyof typeof current] === next[key as keyof typeof next]) ? current : next);
    }
    place(); window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place); if (panel.current) observer?.observe(panel.current);
    return () => { observer?.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); document.body.style.overflow = overflow; if (origin?.isConnected) origin.focus({ preventScroll: true }); };
  }, []);
  return createPortal(<div className="recording-options-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose(); }}><div id={id} ref={panel} role="dialog" aria-modal="true" aria-labelledby={`${id}-heading`} className="recording-options-popover" style={position} onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); onClose(); }
    if (event.key === 'Tab') {
      const controls = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),input:not(:disabled),a[href]');
      if (!controls?.length) return;
      if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls[controls.length - 1].focus(); }
      else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) { event.preventDefault(); controls[0].focus(); }
    }
  }}><header><h2 id={`${id}-heading`}>{t('Recording options')}</h2><button className="quiet-button" ref={close} aria-label={t('Close recording options')} onClick={onClose}><Icon name="close"/></button></header>{children}</div></div>, document.body);
}
