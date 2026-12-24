import type { ReactNode } from 'react';

type IconName = 'book' | 'pen' | 'diary' | 'arrow' | 'sound' | 'leaf';

export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    book: <><path d="M12 6C9 3.7 5.5 3.5 2 4.5v15c3.5-1 7-.8 10 1.5 3-2.3 6.5-2.5 10-1.5v-15c-3.5-1-7-.8-10 1.5Z"/><path d="M12 6v15"/></>,
    pen: <><path d="m15 4 5 5M4 20l5-1 12-12a2.8 2.8 0 0 0-4-4L5 15l-1 5Z"/><path d="m5 15 4 4"/></>,
    diary: <><rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 3v18M3 7h4M3 12h4M3 17h4"/></>,
    arrow: <><path d="M20 12H4m6-6-6 6 6 6"/></>,
    sound: <><path d="m4 9 5 0 5-4v14l-5-4H4V9ZM18 8a7 7 0 0 1 0 8M21 5a11 11 0 0 1 0 14"/></>,
    leaf: <><path d="M12 21C11 12 5 11 4 4c6 0 8 5 8 10 0-8 5-10 8-10 0 8-7 9-8 17Z"/></>,
  };
  return <svg aria-hidden="true" className={`icon ${className}`} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
