import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { useBrewStore } from '@/features/brew/brewStore';
import { replanReadyNotifications } from '@/features/brew/replan';
import { useSettingsStore } from '@/features/settings/settingsStore';

/**
 * Deep link target for the home-screen widget: semaver://brew?start=25
 * starts a single brew (unless one is already running) and shows it.
 */
export default function BrewLink() {
  const { start } = useLocalSearchParams<{ start?: string }>();

  useEffect(() => {
    const settings = useSettingsStore.getState();
    const store = useBrewStore.getState();
    const ready = settings.onboarded && settings.consent.decidedAt !== undefined;
    const busy = store.active !== null || store.chain?.breakStart != null;
    const minutes = Number(start);
    if (ready && !busy && Number.isFinite(minutes) && minutes > 0) {
      store.start(minutes, null);
      void replanReadyNotifications();
    }
    router.replace('/');
  }, [start]);

  return null;
}
