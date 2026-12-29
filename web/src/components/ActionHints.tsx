import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { actionDescriptions, actionLabel, explicitActionDescriptions } from './action-hints';

interface Hint { control: HTMLElement; description: string }
interface Position { left: number; top: number; maxWidth: number }

/** One hover/focus explanation at a time. Reading a hint never invokes an action. */
export function ActionHints() {
  const { t } = useInterfaceLanguage();
  const { key: routeKey } = useLocation();
  const id = useId();
  const [hint, setHint] = useState<Hint | null>(null);
  const [position, setPosition] = useState<Position>({ left: 12, top: 12, maxWidth: 280 });
  const active = useRef<Hint | null>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const descriptions = useMemo(() => new Map(Object.entries(actionDescriptions).flatMap(([label, description]) => [
    [actionLabel(label), t(description)], [actionLabel(t(label)), t(description)],
  ])), [t]);

  useEffect(() => {
    let closeTimer: ReturnType<typeof setTimeout> | undefined;
    let keyboard = true;
    let dismissed: HTMLElement | null = null;
    function clearTimer() { if (closeTimer) clearTimeout(closeTimer); closeTimer = undefined; }
    function hide() { clearTimer(); active.current = null; setHint(null); }
    function controlFor(target: EventTarget | null): HTMLElement | null {
      if (!(target instanceof Element)) return null;
      const control = target.closest<HTMLElement>('button, a, summary');
      if (!control || control.matches(':disabled, [aria-disabled="true"]')) return null;
      if (control.tagName !== 'BUTTON' && !control.matches('.button, .quiet-button, .text-link, .settings-link, [data-action-hint], .account-menu > summary')) return null;
      return control;
    }
    function descriptionFor(control: HTMLElement) {
      const explicit = control.dataset.actionHint;
      if (explicit && explicitActionDescriptions[explicit]) return t(explicitActionDescriptions[explicit]);
      const text = actionLabel(control.matches('.file-tabs button') ? control.firstChild?.textContent ?? '' : control.textContent ?? '');
      const label = actionLabel(control.getAttribute('aria-label') ?? text);
      const match = descriptions.get(label) ?? descriptions.get(text);
      if (match) return match;
      if (label.startsWith(actionLabel(t('Read in')) + ' ')) return t(explicitActionDescriptions['read-language']);
      if (label.startsWith(actionLabel(t('Read chapter')) + ' ')) return t(actionDescriptions['Read chapter']);
      if (label.startsWith(actionLabel(t('Narrator ·')))) return t(explicitActionDescriptions['choose-narrator']);
      if ([t('Read dry comedy'), t('Try dry comedy')].some(value => label === actionLabel(value))) return t(explicitActionDescriptions['read-comedy']);
      if ([t('Read epic fantasy'), t('Try epic fantasy')].some(value => label === actionLabel(value))) return t(explicitActionDescriptions['read-fantasy']);
      return null;
    }
    function show(control: HTMLElement | null) {
      if (!control) return;
      clearTimer();
      if (control === dismissed) return;
      const description = descriptionFor(control);
      if (!description) { hide(); return; }
      if (active.current?.control === control) return;
      const next = { control, description }; active.current = next; setHint(next);
    }
    function over(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      if (event.target instanceof Node && tooltip.current?.contains(event.target)) { clearTimer(); return; }
      const control = controlFor(event.target);
      if (control === dismissed && !(event.relatedTarget instanceof Node && control?.contains(event.relatedTarget))) dismissed = null;
      show(control);
    }
    function out(event: PointerEvent) {
      const related = event.relatedTarget;
      if (related instanceof Node && (tooltip.current?.contains(related) || active.current?.control.contains(related))) return;
      if (dismissed && event.target instanceof Node && dismissed.contains(event.target)) dismissed = null;
      if (active.current?.control === document.activeElement && keyboard) return;
      clearTimer(); closeTimer = setTimeout(hide, 120);
    }
    function focus(event: FocusEvent) { if (keyboard) show(controlFor(event.target)); }
    function blur() { hide(); dismissed = null; }
    function key(event: KeyboardEvent) {
      keyboard = true;
      if (['Escape', 'Enter', ' '].includes(event.key)) { dismissed = active.current?.control ?? null; hide(); }
    }
    function pointer(event: PointerEvent) { keyboard = false; dismissed = controlFor(event.target); hide(); }
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', blur);
    document.addEventListener('keydown', key, true);
    document.addEventListener('pointerdown', pointer, true);
    hide();
    return () => {
      clearTimer(); active.current = null;
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', blur);
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('pointerdown', pointer, true);
    };
  }, [descriptions, routeKey, t]);

  useLayoutEffect(() => {
    if (!hint) return;
    const control = hint.control;
    const tokens = new Set((control.getAttribute('aria-describedby') ?? '').split(/\s+/u).filter(Boolean));
    tokens.add(id); control.setAttribute('aria-describedby', [...tokens].join(' '));
    return () => {
      const remaining = (control.getAttribute('aria-describedby') ?? '').split(/\s+/u).filter(token => token && token !== id);
      if (remaining.length) control.setAttribute('aria-describedby', remaining.join(' ')); else control.removeAttribute('aria-describedby');
    };
  }, [hint, id]);

  useLayoutEffect(() => {
    if (!hint || !tooltip.current) return;
    const element = tooltip.current;
    function place() {
      if (!hint!.control.isConnected) { active.current = null; setHint(null); return; }
      const anchor = hint!.control.getBoundingClientRect();
      if (anchor.bottom < 0 || anchor.top > innerHeight) { active.current = null; setHint(null); return; }
      const box = element.getBoundingClientRect();
      const zoom = Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
      const left = Math.max(12, Math.min(anchor.left + (anchor.width - box.width) / 2, innerWidth - box.width - 12));
      const above = anchor.top - box.height - 10;
      const top = Math.max(12, Math.min(above >= 12 ? above : anchor.bottom + 10, innerHeight - box.height - 12));
      const next = { left: left / zoom, top: top / zoom, maxWidth: Math.min(280, (innerWidth - 24) / zoom) };
      setPosition(previous => previous.left === next.left && previous.top === next.top && previous.maxWidth === next.maxWidth ? previous : next);
    }
    place();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    observer?.observe(element);
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => { observer?.disconnect(); window.removeEventListener('resize', place); document.removeEventListener('scroll', place, true); };
  }, [hint]);

  if (!hint) return null;
  return createPortal(<div className="action-hint" role="tooltip" id={id} ref={tooltip} style={position}><span className="action-hint-label">{t('What happens')}</span><p>{hint.description}</p></div>, document.body);
}
