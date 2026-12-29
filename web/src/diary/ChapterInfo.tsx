import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';

/** Read-only help: hover/focus to read, tap to keep open, Escape/outside tap to close. */
export function ChapterInfo({ children }: { children: ReactNode }) {
  const { t } = useInterfaceLanguage(); const id = useId();
  const trigger = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const pinned = useRef(false), hovered = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 12, top: 12, width: 280, maxHeight: 500 });
  function clearTimer() { if (timer.current) clearTimeout(timer.current); timer.current = null; }
  function close() { clearTimer(); pinned.current = false; setOpen(false); }
  function show() { clearTimer(); setOpen(true); }
  function leave() {
    hovered.current = false; clearTimer();
    timer.current = setTimeout(() => { if (!pinned.current && !hovered.current && document.activeElement !== trigger.current) setOpen(false); }, 120);
  }
  useEffect(() => () => clearTimer(), []);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) { if (event.target instanceof Node && !trigger.current?.contains(event.target) && !panel.current?.contains(event.target)) close(); }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') { event.preventDefault(); close(); } }
    document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', escape, true);
    return () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', escape, true); };
  }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      if (!trigger.current || !panel.current) return;
      const anchor = trigger.current.getBoundingClientRect(), box = panel.current.getBoundingClientRect();
      if (anchor.bottom < 0 || anchor.top > innerHeight) { close(); return; }
      const zoom = Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
      const left = Math.max(12, Math.min(anchor.right - box.width, innerWidth - box.width - 12));
      const above = anchor.top - box.height - 10;
      const top = Math.max(12, Math.min(above >= 12 ? above : anchor.bottom + 10, innerHeight - box.height - 12));
      const next = { left: left / zoom, top: top / zoom, width: Math.min(280, (innerWidth - 24) / zoom), maxHeight: (innerHeight - 24) / zoom };
      setPosition(previous => Object.keys(next).every(key => previous[key as keyof typeof next] === next[key as keyof typeof next]) ? previous : next);
    }
    place(); window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place); if (panel.current) observer?.observe(panel.current);
    return () => { observer?.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open]);
  return <>
    <button ref={trigger} type="button" className="quiet-button chapter-info-button" aria-label={t('About book chapters')} aria-expanded={open} aria-controls={open ? id : undefined} aria-describedby={open ? id : undefined}
      onPointerEnter={event => { if (event.pointerType !== 'touch') { hovered.current = true; show(); } }} onPointerLeave={leave}
      onFocus={show} onBlur={() => { if (!pinned.current && !hovered.current) close(); }}
      onKeyDown={event => { if (event.key === 'Tab') close(); }}
      onClick={() => { if (pinned.current) close(); else { pinned.current = true; show(); } }}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg>
    </button>
    {open && createPortal(<div id={id} role="tooltip" ref={panel} className="chapter-info-popover" style={position}
      onPointerEnter={() => { hovered.current = true; clearTimer(); }} onPointerLeave={leave}>{children}</div>, document.body)}
  </>;
}
