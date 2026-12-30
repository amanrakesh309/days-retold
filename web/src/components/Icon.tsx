import type { ReactNode } from 'react';

type IconName = 'plus' | 'book' | 'pen' | 'diary' | 'arrow' | 'sound' | 'leaf' | 'calendar' | 'settings' | 'home' | 'files' | 'user' | 'search' | 'filter' | 'sort' | 'close' | 'gallery' | 'list' | 'eye' | 'feedback';

export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    plus: <path d="M12 4v16M4 12h16"/>,
    feedback: <><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h7"/></>,
    gallery: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    list: <><path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    filter: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="var(--paper)"/><circle cx="15" cy="17" r="2.5" fill="var(--paper)"/></>,
    sort: <><path d="M8 4v16m-4-4 4 4 4-4M14 5h6M14 10h4M14 15h2"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    home: <><path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/></>,
    files: <><path d="M3 7h7l2 3h9v11H3V7Z"/><path d="M3 7V4h7l2 3h9v3"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m9 3-1 3-3 1-2 3 2 2-1 3 3 2 1 3 3 1 2-2 3 1 2-3 3-1 1-3-2-2 1-3-3-2-1-3-3-1-2 2-3-1Z"/></>,
    calendar: <><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v5M16 3v5M4 11h16"/></>,
    book: <><path d="M12 6C9 3.7 5.5 3.5 2 4.5v15c3.5-1 7-.8 10 1.5 3-2.3 6.5-2.5 10-1.5v-15c-3.5-1-7-.8-10 1.5Z"/><path d="M12 6v15"/></>,
    pen: <><path d="m15 4 5 5M4 20l5-1 12-12a2.8 2.8 0 0 0-4-4L5 15l-1 5Z"/><path d="m5 15 4 4"/></>,
    diary: <><rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 3v18M3 7h4M3 12h4M3 17h4"/></>,
    arrow: <><path d="M20 12H4m6-6-6 6 6 6"/></>,
    sound: <><path d="m4 9 5 0 5-4v14l-5-4H4V9ZM18 8a7 7 0 0 1 0 8M21 5a11 11 0 0 1 0 14"/></>,
    leaf: <><path d="M12 21C11 12 5 11 4 4c6 0 8 5 8 10 0-8 5-10 8-10 0 8-7 9-8 17Z"/></>,
  };
  return <svg aria-hidden="true" className={`icon ${className}`} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
