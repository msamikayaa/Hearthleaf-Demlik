import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SteepFocus } from 'steep-focus';

import { useBrewStore } from './brewStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { gameDayKey } from './calendar';
import { syncWidget } from '@/features/widget/widget';
import i18n from '@/lib/i18n';
import {
  cancelCold,
  cancelReady,
  scheduleCold,
  setupNotificationChannel,
  syncReminder,
} from './notifications';

/** Re-plan the daily reminder from the current setting and today's brews. */
export function resyncReminder() {
  const today = gameDayKey(new Date());
  const brewedToday = useBrewStore
    .getState()
    .history.some((h) => h.day === today && h.result === 'completed');
  void syncReminder(useSettingsStore.getState().reminderHour, brewedToday);
}

/**
 * App-wide brew lifecycle: judge absences on return, warn when the user
 * leaves for another app (not when they lock the screen).
 */
export function useBrewLifecycle() {
  useEffect(() => {
    void setupNotificationChannel().then(resyncReminder);
    // Settle anything that finished while the app was closed.
    const rec = useBrewStore.getState().evaluate();
    if (rec) void cancelReady();
    const pushWidget = () => syncWidget(useBrewStore.getState().history, i18n.language);
    pushWidget();
    const unsubHistory = useBrewStore.subscribe((s, prev) => {
      if (s.history !== prev.history) {
        resyncReminder();
        pushWidget();
      }
    });
    i18n.on('languageChanged', pushWidget);

    const sub = AppState.addEventListener('change', (state) => {
      const store = useBrewStore.getState();
      if (state === 'active') pushWidget();
      if (!store.active) return;
      if (state === 'background') {
        const screenOn = SteepFocus ? SteepFocus.isInteractive() : false;
        if (screenOn) void scheduleCold();
      } else if (state === 'active') {
        void cancelCold();
        const record = store.evaluate();
        if (record && record.result !== 'completed') void cancelReady();
      }
    });
    return () => {
      sub.remove();
      unsubHistory();
      i18n.off('languageChanged', pushWidget);
    };
  }, []);
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = `${m}`.padStart(2, '0');
  const ss = `${s}`.padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
