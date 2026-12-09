import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { useSettingsStore } from '@/features/settings/settingsStore';
import en from './locales/en.json';
import tr from './locales/tr.json';
import { DEFAULT_LOCALE, resolveLocale } from './resolveLocale';

const i18n = createInstance();

export const resources = {
  en: { translation: en },
  tr: { translation: tr },
} as const;

export function currentDeviceLocale() {
  return resolveLocale(
    useSettingsStore.getState().locale,
    getLocales().map((l) => l.languageCode),
  );
}

let initialised = false;

export function initI18n() {
  if (initialised) return i18n;
  initialised = true;
  void i18n.use(initReactI18next).init({
    resources,
    lng: currentDeviceLocale(),
    fallbackLng: DEFAULT_LOCALE,
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  // Follow later changes made in Settings.
  useSettingsStore.subscribe((state, prev) => {
    if (state.locale !== prev.locale) void i18n.changeLanguage(currentDeviceLocale());
  });
  return i18n;
}

export default i18n;
