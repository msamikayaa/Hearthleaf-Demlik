/** Local-time helpers. The game day rolls over at 04:00 so night owls keep their day. */

export const DAY_ROLLOVER_HOUR = 4;

export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** "YYYY-MM-DD" of the game day containing `date` (local time). */
export function gameDayKey(date: Date): string {
  const d = new Date(date.getTime());
  if (d.getHours() < DAY_ROLLOVER_HOUR) d.setDate(d.getDate() - 1);
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function dayPartOf(date: Date): DayPart {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 22) return 'evening';
  return 'night';
}

/** Meteorological seasons; `southern` flips them for the southern hemisphere. */
export function seasonOf(date: Date, southern = false): Season {
  const m = date.getMonth(); // 0 = Jan
  const north: Season =
    m >= 2 && m <= 4
      ? 'spring'
      : m >= 5 && m <= 7
        ? 'summer'
        : m >= 8 && m <= 10
          ? 'autumn'
          : 'winter';
  if (!southern) return north;
  const flip: Record<Season, Season> = {
    spring: 'autumn',
    summer: 'winter',
    autumn: 'spring',
    winter: 'summer',
  };
  return flip[north];
}

/** Days between two game-day keys (b - a). */
export function daysBetween(a: string, b: string): number {
  const toUtc = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}
