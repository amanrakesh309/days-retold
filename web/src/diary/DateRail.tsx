import { Link } from 'react-router-dom';
import type { Entry } from '../storage';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';

function ordinal(day: number) {
  if (day % 100 >= 11 && day % 100 <= 13) return 'th';
  return day % 10 === 1 ? 'st' : day % 10 === 2 ? 'nd' : day % 10 === 3 ? 'rd' : 'th';
}
export function DateRail({ entries, selected, disabled = false, onSelect }: {
  entries: Entry[]; selected?: Entry | null; disabled?: boolean; onSelect?(entryId: string): void;
}) {
  const { path } = useWorkspace(); const { t, locale, language } = useInterfaceLanguage();
  const savedEntries = entries.filter(entry => entry.originalText !== null);
  const dates = [...new Set(savedEntries.map(entry => entry.localDate))].sort((a,b) => b.localeCompare(a));
  if (!dates.length) return <div className="date-tab-space" aria-hidden="true"/>;
  return <nav className="date-rail date-tabs" aria-label={t('Browse dates')}>{dates.map(date => {
    const matches = savedEntries.filter(entry => entry.localDate === date), day = new Date(`${date}T12:00:00`);
    const current = selected?.localDate === date;
    const target = current && selected?.originalText !== null ? selected!.entryId : matches[0].entryId;
    const label = `${new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(day)} · ${t('{count} saved', { count: matches.length })}`;
    return <Link key={date} to={path('/today', target)} aria-label={label} aria-current={current ? 'date' : undefined} aria-disabled={disabled || undefined} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (disabled || onSelect) { event.preventDefault(); if (!disabled) onSelect?.(target); }
    }}><time dateTime={date}><span>{new Intl.DateTimeFormat(locale, { month: 'short' }).format(day)}</span><strong>{day.getDate().toLocaleString(locale)}{language === 'en' && <sup>{ordinal(day.getDate())}</sup>}</strong></time></Link>;
  })}</nav>;
}
