/**
 * Due dates are calendar days in the player's time zone, written 'YYYY-MM-DD'. Days sort as
 * strings, so `due <= today` compares them.
 */
export type Day = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function dayOf(date: Date): Day {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(day: Day, days: number): Day {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return dayOf(new Date(year, month - 1, date + days));
}

export function isDay(value: unknown): value is Day {
  return (
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value
  );
}
