import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import './confirmation.css';

export function ConfirmDialog({ title, children, confirmLabel, busy, onCancel, onConfirm, returnFocus }: {
  title: string; children: ReactNode; confirmLabel: string; busy?: boolean;
  returnFocus?: RefObject<HTMLElement | null>;
  onCancel(): void; onConfirm(): void;
}) {
  const { t } = useInterfaceLanguage();
  const cancel = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId(); const descriptionId = useId();
  useEffect(() => {
    const origin = returnFocus?.current ?? document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancel.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = overflow; const target = returnFocus?.current ?? origin; if (target?.isConnected) target.focus({ preventScroll: true }); };
  }, []);
  return <div className="dialog-backdrop confirmation-backdrop" onClick={event => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
    <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} ref={panel}
      onKeyDown={event => {
        if (event.key === 'Escape' && !busy) { event.preventDefault(); onCancel(); }
        if (event.key === 'Tab') {
          const controls = panel.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,[tabindex]:not([tabindex="-1"])');
          if (!controls?.length) return;
          const first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }}>
      <header className="confirmation-heading"><h2 id={titleId}>{title}</h2><div className="confirmation-rule" aria-hidden="true"><span/>◆<span/></div></header>
      <div className="confirmation-body" id={descriptionId}>{children}</div>
      <footer className="dialog-actions"><button ref={cancel} className="button button--secondary" onClick={onCancel} disabled={busy}>{t("Cancel")}</button><button className="button button--danger" onClick={onConfirm} disabled={busy}>{busy ? t("Please wait…") : confirmLabel}</button></footer>
    </div>
  </div>;
}
