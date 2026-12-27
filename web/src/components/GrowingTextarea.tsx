import { forwardRef, useCallback, useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

/** Grow with the words without undoing a writer's manual expansion. CSS bounds the compact view. */
export const GrowingTextarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }>(function GrowingTextarea({ value, ...props }, forwardedRef) {
  const field = useRef<HTMLTextAreaElement | null>(null);
  const attach = useCallback((node: HTMLTextAreaElement | null) => {
    field.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }, [forwardedRef]);
  useLayoutEffect(() => {
    const node = field.current;
    if (!node) return;
    function grow() {
      if (!node || !node.clientHeight) return;
      const style = getComputedStyle(node);
      const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const maximum = parseFloat(style.maxHeight) || Infinity;
      const height = Math.min(node.scrollHeight + border, maximum);
      if (height > node.clientHeight + border) node.style.height = `${height}px`;
    }
    grow();
    let width = node.clientWidth;
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      if (node.clientWidth !== width) { width = node.clientWidth; grow(); }
    });
    observer?.observe(node);
    return () => observer?.disconnect();
  }, [value]);
  return <textarea {...props} ref={attach} value={value}/>;
});
