import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Entry } from '../storage';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { writingPath } from '../app/writing-path';
import { calendarMonth, moveMonth } from '../domain/calendar';
import { localDate } from '../diary/DiaryDate';

export function Calendar({ entries, busy = false }: { entries: Entry[]; busy?: boolean }) {
  const { path, diary } = useWorkspace(); const { t, locale } = useInterfaceLanguage();
  const now = new Date(), today = localDate(now);
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const days = calendarMonth(view.year, view.month);
  const rows = Array.from({ length: 6 }, (_, index) => days.slice(index * 7, index * 7 + 7));
  const byDate = new Map<string, Entry[]>();
  for (const entry of entries) byDate.set(entry.localDate, [...(byDate.get(entry.localDate) ?? []), entry]);
  const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(view.year, view.month, 1, 12));
  return <section className="calendar-card" aria-label={t('Your calendar')} aria-busy={busy}>
    <div className="calendar-toolbar"><h2>{month}</h2><div><button type="button" aria-label={t('Previous month')} onClick={() => setView(value => moveMonth(value.year, value.month, -1))}>‹</button><button className="calendar-reset" onClick={() => setView({ year: now.getFullYear(), month: now.getMonth() })} aria-label={t('Return to this month')}>{t('Today')}</button><button type="button" aria-label={t('Next month')} onClick={() => setView(value => moveMonth(value.year, value.month, 1))}>›</button></div></div>
    <table className="calendar-table"><thead><tr>{Array.from({ length: 7 }, (_, day) => <th scope="col" key={day}>{new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2026, 11, 28 + day, 12))}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{row.map(day => {
      const saved = byDate.get(day.date) ?? [], isToday = day.date === today;
      const date = new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(new Date(`${day.date}T12:00:00`));
      const label = `${date} · ${saved.length ? t('{count} saved', { count: saved.length }) : t('No saved entries on this date.')}`;
      return <td key={day.date} className={`${day.inMonth ? '' : 'calendar-outside'}${saved.length ? ' calendar-has-entries' : ''}${isToday ? ' calendar-today' : ''}`}>
        {saved.length || isToday ? <Link to={saved.length ? path('/today', saved[0].entryId) : writingPath(path('/today'), Boolean(diary?.setupComplete))} aria-label={label} aria-current={isToday ? 'date' : undefined}><span>{day.day.toLocaleString(locale)}</span>{saved.length > 0 && <i aria-hidden="true"/>}</Link> : <span className="calendar-day" aria-label={label}>{day.day.toLocaleString(locale)}</span>}
      </td>;
    })}</tr>)}</tbody></table>
    <p className="calendar-key"><span aria-hidden="true"/>{t('Days with entries')}</p>
  </section>;
}
