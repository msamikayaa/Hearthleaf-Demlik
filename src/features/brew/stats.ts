import { daysBetween, gameDayKey } from './calendar';
import type { BrewRecord } from './settle';

export type BrewStats = {
  todayMinutes: number;
  weekMinutes: number;
  currentStreak: number;
  bestStreak: number;
  completedCount: number;
};

/** Phone-free minutes count from every brew (even bitter ones, as honest time). */
export function computeStats(history: readonly BrewRecord[], now: Date): BrewStats {
  const today = gameDayKey(now);
  let todayMinutes = 0;
  let weekMinutes = 0;
  const completedDays = new Set<string>();
  let completedCount = 0;
  for (const h of history) {
    const age = daysBetween(h.day, today);
    if (age === 0) todayMinutes += h.minutes;
    if (age >= 0 && age < 7) weekMinutes += h.minutes;
    if (h.result === 'completed') {
      completedDays.add(h.day);
      completedCount++;
    }
  }

  const days = [...completedDays].sort();
  let best = 0;
  let run = 0;
  let prev: string | undefined;
  for (const d of days) {
    run = prev !== undefined && daysBetween(prev, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }

  // The current streak survives until the end of today even if today has no brew yet.
  let current = 0;
  const last = days[days.length - 1];
  if (last !== undefined && daysBetween(last, today) <= 1) {
    current = 1;
    for (let i = days.length - 1; i > 0; i--) {
      if (daysBetween(days[i - 1] as string, days[i] as string) === 1) current++;
      else break;
    }
  }

  return { todayMinutes, weekMinutes, currentStreak: current, bestStreak: best, completedCount };
}
