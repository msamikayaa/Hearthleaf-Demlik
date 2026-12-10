import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage/mmkv';

export type ThemePreference = 'system' | 'light' | 'dark';
export type SupportedLocale = 'en' | 'tr';

export type Consent = {
  analytics: boolean;
  crashReports: boolean;
  /** ISO timestamp of the user's choice; undefined means "not asked yet". */
  decidedAt?: string;
};

type SettingsState = {
  /** undefined = follow the device language. */
  locale?: SupportedLocale;
  theme: ThemePreference;
  sound: boolean;
  music: boolean;
  haptics: boolean;
  consent: Consent;
  onboarded: boolean;
  /** Hour of the gentle daily reminder; null = off. */
  reminderHour: number | null;
  /** Samovar simmer sound while brewing (off by default). */
  ambient: boolean;
  setAmbient: (on: boolean) => void;
  setReminderHour: (hour: number | null) => void;
  /** Back to first-launch defaults (used by "Delete my data"). */
  resetSettings: () => void;
  setOnboarded: () => void;
  setLocale: (locale: SupportedLocale | undefined) => void;
  setTheme: (theme: ThemePreference) => void;
  setConsent: (consent: Omit<Consent, 'decidedAt'>) => void;
  toggle: (key: 'sound' | 'music' | 'haptics') => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      locale: undefined,
      theme: 'system',
      sound: true,
      music: true,
      haptics: true,
      consent: { analytics: false, crashReports: false },
      onboarded: false,
      reminderHour: null,
      ambient: false,
      setAmbient: (ambient) => set({ ambient }),
      setReminderHour: (reminderHour) => set({ reminderHour }),
      resetSettings: () =>
        set({
          locale: undefined,
          theme: 'system',
          sound: true,
          music: true,
          haptics: true,
          consent: { analytics: false, crashReports: false },
          onboarded: false,
          reminderHour: null,
          ambient: false,
        }),
      setOnboarded: () => set({ onboarded: true }),
      setLocale: (locale) => set({ locale }),
      setTheme: (theme) => set({ theme }),
      setConsent: (consent) =>
        set({ consent: { ...consent, decidedAt: new Date().toISOString() } }),
      toggle: (key) => set((s) => ({ [key]: !s[key] }) as Pick<SettingsState, typeof key>),
    }),
    {
      name: 'settings',
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({
        locale,
        theme,
        sound,
        music,
        haptics,
        consent,
        onboarded,
        reminderHour,
        ambient,
      }) => ({
        ambient,
        onboarded,
        reminderHour,
        locale,
        theme,
        sound,
        music,
        haptics,
        consent,
      }),
    },
  ),
);
