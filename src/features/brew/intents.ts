import { daysBetween, gameDayKey } from './calendar';
import type { BrewRecord } from './settle';

/** What a brew is for. Optional; picked on the Brew screen. */
export const INTENTS = ['study', 'work', 'read', 'create', 'rest'] as const;
export type IntentId = (typeof INTENTS)[number];

export type IntentTotal = { intent: IntentId | null; minutes: number };

/** Phone-free minutes per intention over the last `days` game days, largest first. */
export function minutesByIntent(
  history: readonly BrewRecord[],
  now: Date,
  days = 30,
): IntentTotal[] {
  const today = gameDayKey(now);
  const totals = new Map<IntentId | null, number>();
  for (const h of history) {
    const age = daysBetween(h.day, today);
    if (age < 0 || age >= days || h.minutes <= 0) continue;
    const k = h.intent ?? null;
    totals.set(k, (totals.get(k) ?? 0) + h.minutes);
  }
  return [...totals.entries()]
    .map(([intent, minutes]) => ({ intent, minutes }))
    .sort((a, b) => b.minutes - a.minutes);
}
