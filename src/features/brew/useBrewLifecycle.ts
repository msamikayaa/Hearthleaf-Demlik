import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SteepFocus } from 'steep-focus';

import { useBrewStore } from './brewStore';
import { cancelCold, cancelReady, scheduleCold, setupNotificationChannel } from './notifications';

/**
 * App-wide brew lifecycle: judge absences on return, warn when the user
 * leaves for another app (not when they lock the screen).
 */
export function useBrewLifecycle() {
  useEffect(() => {
    void setupNotificationChannel();
    // Settle anything that finished while the app was closed.
    const rec = useBrewStore.getState().evaluate();
    if (rec) void cancelReady();

    const sub = AppState.addEventListener('change', (state) => {
      const store = useBrewStore.getState();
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
    return () => sub.remove();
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
