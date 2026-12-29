export function isoDay(date = new Date()) { return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-'); }

export function calendarMonth(year: number, month: number) {
  const first = new Date(year, month, 1, 12);
  const offset = (first.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, index - offset + 1, 12);
    return { date: isoDay(date), day: date.getDate(), inMonth: date.getMonth() === month };
  });
}
export function moveMonth(year: number, month: number, direction: number) {
  const next = new Date(year, month + direction, 1, 12);
  return { year: next.getFullYear(), month: next.getMonth() };
}
export function isDiaryDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime()) && isoDay(date) === value;
}

/** Local noon keeps calendar days stable across daylight-saving clock changes. */
export function moveDiaryDay(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + offset);
  return isoDay(date);
}
export function calendarWeek(day: string) {
  const offset = (new Date(`${day}T12:00:00`).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => {
    const date = moveDiaryDay(day, index - offset);
    return { date, day: new Date(`${date}T12:00:00`).getDate() };
  });
}
