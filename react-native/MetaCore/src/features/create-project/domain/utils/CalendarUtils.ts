export function isoDayNumber(iso: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);

  if (!match) return Number.NaN;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return Number.NaN;
  }

  return date.getTime() / 86400000;
}

export function todayIso(): string {
  const date = new Date();

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}`;
}

export function addCalendarDays(
  iso: string,
  days: number
): string {
  const dayNumber = isoDayNumber(iso);

  if (!Number.isFinite(dayNumber)) return iso;

  return new Date(
    (dayNumber + days) * 86400000
  ).toISOString().slice(0, 10);
}