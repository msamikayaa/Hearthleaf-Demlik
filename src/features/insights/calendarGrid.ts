import type { BrewRecord } from '@/features/brew/settle';

export type CalendarCell = {
  day: string;
  date: number;
  minutes: number;
  completed: boolean;
} | null;

function key(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Month grid of game days, weeks starting on Monday; null pads the first and
 * last week. `month` is 0-based like Date.
 */
export function monthGrid(
  history: readonly BrewRecord[],
  year: number,
  month: number,
): CalendarCell[][] {
  const perDay = new Map<string, { minutes: number; completed: boolean }>();
  for (const h of history) {
    const cur = perDay.get(h.day) ?? { minutes: 0, completed: false };
    cur.minutes += h.minutes;
    cur.completed ||= h.result === 'completed';
    perDay.set(h.day, cur);
  }
  const days = new Date(year, month + 1, 0).getDate();
  const lead = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
  const cells: CalendarCell[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) {
    const k = key(year, month, d);
    const v = perDay.get(k);
    cells.push({ day: k, date: d, minutes: v?.minutes ?? 0, completed: v?.completed ?? false });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** 0..4 intensity bucket for a day's minutes (for colouring). */
export function intensity(minutes: number): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) return 0;
  if (minutes < 25) return 1;
  if (minutes < 50) return 2;
  if (minutes < 90) return 3;
  return 4;
}
