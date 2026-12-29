import { describe, expect, it } from 'vitest';
import { calendarMonth, calendarWeek, isoDay, isDiaryDate, moveDiaryDay, moveMonth } from './calendar';

describe('local diary calendar', () => {
  it('places leap day in a Monday-first six-week grid without UTC date conversion', () => {
    const days = calendarMonth(2028, 1);
    expect(days).toHaveLength(42);
    expect(new Date(`${days[0].date}T12:00:00`).getDay()).toBe(1);
    expect(days.filter(day => day.inMonth)).toHaveLength(29);
    expect(days.filter(day => day.inMonth).at(-1)?.date).toBe('2028-02-29');
    expect(isoDay(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
  it('moves across years and rejects impossible diary dates', () => {
    expect(moveMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(moveMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(isDiaryDate('2028-02-29')).toBe(true);
    expect(isDiaryDate('2026-02-29')).toBe(false);
    expect(isDiaryDate('2026-12-32')).toBe(false);
  });
  it('shows a complete Monday-first week across the year boundary', () => {
    expect(calendarWeek('2026-12-29').map(day => day.date)).toEqual(['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
    expect(moveDiaryDay('2026-12-29',7)).toBe('2027-01-05');
    expect(moveDiaryDay('2027-01-05',-7)).toBe('2026-12-29');
  });
  it('keeps seven distinct local dates around leap day and clock-change weeks', () => {
    expect(calendarWeek('2028-02-29').map(day=>day.date)).toContain('2028-02-29');
    for(const anchor of ['2026-03-08','2026-11-01']) {
      const days=calendarWeek(anchor);expect(new Set(days.map(day=>day.date)).size).toBe(7);
      expect(new Date(`${days[0].date}T12:00:00`).getDay()).toBe(1);
      expect(days.every((day,index)=>day.date===moveDiaryDay(days[0].date,index))).toBe(true);
    }
  });
});
