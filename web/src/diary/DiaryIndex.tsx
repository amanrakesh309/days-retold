import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Entry } from '../storage';
import { useWorkspace } from '../app/WorkspaceContext';
import { useInterfaceLanguage } from '../app/InterfaceLanguage';
import { calendarWeek, isDiaryDate, moveDiaryDay, isoDay } from '../domain/calendar';
import { diaryDayPath } from './day-path';

export function DiaryIndex({ entries, date, selectedId, disabled, onDate }: {
  entries: Entry[]; date: string; selectedId?: string; disabled: boolean;
  onDate(date: string, focusId: string): void;
}) {
  const { t, locale } = useInterfaceLanguage(); const { path } = useWorkspace();
  const strip = useRef<HTMLDivElement>(null), selectedDay = useRef<HTMLButtonElement>(null);
  const days = calendarWeek(date), first = new Date(`${days[0].date}T12:00:00`), last = new Date(`${days[6].date}T12:00:00`);
  const short = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const year = new Intl.DateTimeFormat(locale, { year: 'numeric' });
  const previous = moveDiaryDay(date, -7), next = moveDiaryDay(date, 7);
  const counts = new Map<string, number>();
  entries.forEach(entry => counts.set(entry.localDate, (counts.get(entry.localDate) ?? 0) + 1));
  const dayEntries = entries.filter(entry => entry.localDate === date);
  useEffect(() => {
    if (!strip.current || !selectedDay.current) return;
    // Reveal the selected weekday within the strip without moving the reading page vertically.
    strip.current.scrollLeft = Math.max(0, selectedDay.current.offsetLeft - (strip.current.clientWidth - selectedDay.current.offsetWidth) / 2);
  }, [date]);
  return <aside className="diary-date-index" aria-label={t('Diary dates')}>
    <section className="diary-week" aria-label={t('Diary week')}>
      <header className="diary-week-heading">
        <button id="diary-previous-week" className="quiet-button" aria-label={t('Previous week')} disabled={disabled || !isDiaryDate(previous)} onClick={() => onDate(previous, 'diary-previous-week')}><span aria-hidden="true">‹</span></button>
        <h2 aria-live="polite"><span>{short.format(first)} – {short.format(last)}</span><small>{first.getFullYear() === last.getFullYear() ? year.format(first) : `${year.format(first)} – ${year.format(last)}`}</small></h2>
        <button id="diary-next-week" className="quiet-button" aria-label={t('Next week')} disabled={disabled || !isDiaryDate(next)} onClick={() => onDate(next, 'diary-next-week')}><span aria-hidden="true">›</span></button>
      </header>
      <div className="diary-week-days" role="group" aria-label={t('Choose a day')} ref={strip}>{days.map(day => {
        const current = day.date === date, count = counts.get(day.date) ?? 0;
        const label = `${new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(new Date(`${day.date}T12:00:00`))} · ${count ? t('{count} saved', { count }) : t('No saved entries on this date.')}`;
        return <button key={day.date} id={`diary-day-${day.date}`} ref={current ? selectedDay : undefined} className="diary-week-day" aria-label={label} aria-pressed={current} aria-current={day.date === isoDay() ? 'date' : undefined} disabled={disabled || !isDiaryDate(day.date)} onClick={() => onDate(day.date, `diary-day-${day.date}`)}>
          <span aria-hidden="true">{new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(`${day.date}T12:00:00`))}</span><strong aria-hidden="true">{day.day.toLocaleString(locale)}</strong><i data-has-entries={count > 0} aria-hidden="true"/>
        </button>;
      })}</div>
    </section>
    <div className="diary-index-date"><h3>{new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${date}T12:00:00`))}</h3><span>{t('{count} entries', { count: dayEntries.length })}</span></div>
    <nav className="entry-list" aria-label={t('Diary entries')} aria-busy={disabled}>
      {dayEntries.map(entry => {
        const saved = new Date(entry.savedAt ?? entry.createdAt);
        return <Link key={entry.entryId} to={diaryDayPath(path('/diary', entry.entryId), date)} state={{ returnFocus: 'diary-entry-title', diaryEntryTurn: true }} aria-current={selectedId === entry.entryId ? 'true' : undefined} aria-disabled={disabled || undefined} onClick={event => { if (disabled) event.preventDefault(); }}>
          {!Number.isNaN(saved.getTime()) && <time dateTime={entry.savedAt ?? entry.createdAt}>{new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(saved)}</time>}
          <span className="entry-list-preview">{entry.originalText?.split('\n').find(line => line.trim()) || t('Untitled entry')}</span>{entry.draftText !== null && <small>{t('Unfinished edit')}</small>}<span className="entry-list-chevron" aria-hidden="true">›</span>
        </Link>;
      })}
      {!disabled && !dayEntries.length && <p className="diary-index-empty">{t('No saved entries on this date.')}</p>}
    </nav>
  </aside>;
}
