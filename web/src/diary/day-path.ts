export function diaryDayPath(base: string, date: string) {
  const [pathname, search = ''] = base.split('?');
  const query = new URLSearchParams(search);
  query.set('date', date);
  return `${pathname}?${query}`;
}
