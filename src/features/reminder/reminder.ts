import { gameDayKey } from '@/features/brew/calendar';

export const REMINDER_HOURS = [8, 12, 17, 21] as const;

/**
 * When the next gentle daily reminder should fire. It skips today when the
 * player already finished a brew on this game day (which rolls at 04:00), so
 * it never nags someone who already showed up.
 */
export function nextReminderAt(now: Date, hour: number, brewedToday: boolean): Date {
  const at = new Date(now.getTime());
  at.setHours(hour, 0, 0, 0);
  if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
  if (brewedToday && gameDayKey(at) === gameDayKey(now)) at.setDate(at.getDate() + 1);
  return at;
}
