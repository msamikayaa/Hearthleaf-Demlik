import type { BrewRecord } from './settle';

/**
 * "Was it a phone call?" (PLAN V7). An incoming call on Android looks like an
 * app switch with the screen on, and we do not ask for the phone permission
 * to tell them apart. So a bitter brew caused by an app switch can be undone
 * once per game day, and the brew simply continues.
 */
export function canRescue(
  record: BrewRecord | null,
  lastRescueDay: string | null,
  today: string,
): boolean {
  if (!record || record.result !== 'bitter') return false;
  if (record.away?.classification !== 'app_switch') return false;
  return lastRescueDay !== today;
}
