import { SteepFocus } from 'steep-focus';

import { gameDayKey } from '@/features/brew/calendar';
import type { BrewRecord } from '@/features/brew/settle';
import { computeStats } from '@/features/brew/stats';

export type WidgetSnapshot = {
  streak: number;
  lastBrewDay: string;
  todayCups: number;
  todayMinutes: number;
  dayKey: string;
};

/** The numbers the home-screen widget shows, from brew history (pure). */
export function widgetSnapshot(history: readonly BrewRecord[], now: Date): WidgetSnapshot {
  const dayKey = gameDayKey(now);
  const stats = computeStats(history, now);
  const lastBrewDay = history.find((h) => h.result === 'completed')?.day ?? '';
  const todayCups = history.filter((h) => h.day === dayKey && h.result === 'completed').length;
  return {
    streak: stats.currentStreak,
    lastBrewDay,
    todayCups,
    todayMinutes: stats.todayMinutes,
    dayKey,
  };
}

/** Sends the snapshot to the widget. Does nothing where there is no widget. */
export function syncWidget(history: readonly BrewRecord[], lang: string, now = new Date()) {
  try {
    const s = widgetSnapshot(history, now);
    SteepFocus?.updateWidget?.(
      s.streak,
      s.lastBrewDay,
      s.todayCups,
      s.todayMinutes,
      s.dayKey,
      lang,
    );
  } catch (e) {
    // An older native build without the widget function must not crash the app.
    console.warn('Widget update failed', e);
  }
}
