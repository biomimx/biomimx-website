const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const parts = (d: Date) => ({ y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() });

export function formatDate(date: Date): string {
  const p = parts(date);
  return `${MONTHS[p.m]} ${p.d}, ${p.y}`;
}

export function formatNewsDate(data: { date: Date; endDate?: Date; dateLabel?: string }): string {
  if (data.dateLabel) return data.dateLabel;
  if (!data.endDate) return formatDate(data.date);
  const a = parts(data.date);
  const b = parts(data.endDate);
  if (a.y === b.y && a.m === b.m) return `${MONTHS[a.m]} ${a.d}–${b.d}, ${a.y}`;
  return `${MONTHS[a.m]} ${a.d} – ${MONTHS[b.m]} ${b.d}, ${b.y}`;
}

export function formatMonth(yyyyMm: string): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
