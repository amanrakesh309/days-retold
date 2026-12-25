import { useEffect, useRef, type ReactNode, type RefObject } from 'react';

export function ConfirmDialog({ title, children, confirmLabel, busy, onCancel, onConfirm, returnFocus }: {
  title: string; children: ReactNode; confirmLabel: string; busy?: boolean;
  returnFocus?: RefObject<HTMLElement | null>;
  onCancel(): void; onConfirm(): void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const origin = returnFocus?.current ?? document.activeElement as HTMLElement | null;
    cancel.current?.focus();
    return () => { if (origin?.isConnected) origin.focus({ preventScroll: true }); };
  }, []);
  return <div className="dialog-backdrop" onClick={event => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
    <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirmation-title" ref={panel}
      onKeyDown={event => {
        if (event.key === 'Escape' && !busy) onCancel();
        if (event.key === 'Tab') {
          const controls = panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
          if (!controls?.length) return;
          const first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }}>
      <h2 id="confirmation-title">{title}</h2>{children}
      <div className="dialog-actions"><button ref={cancel} className="quiet-button" onClick={onCancel} disabled={busy}>Cancel</button><button className="button button--danger" onClick={onConfirm} disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</button></div>
    </div>
  </div>;
}
