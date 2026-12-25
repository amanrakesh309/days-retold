export function localDate(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export function DiaryDate({ date = localDate() }: { date?: string }) {
  return <div className="date-line"><time dateTime={date}>{new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${date}T12:00:00`))}</time><span aria-hidden="true">✦</span></div>;
}
