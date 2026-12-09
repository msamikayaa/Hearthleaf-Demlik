import type { SupportedLocale } from '@/features/settings/settingsStore';

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['en', 'tr'] as const;
export const DEFAULT_LOCALE: SupportedLocale = 'en';

/**
 * Picks the UI language: explicit user choice first, then the first device
 * language we support, otherwise English.
 */
export function resolveLocale(
  userChoice: SupportedLocale | undefined,
  deviceLanguageCodes: readonly (string | null | undefined)[],
): SupportedLocale {
  if (userChoice) return userChoice;
  for (const code of deviceLanguageCodes) {
    const base = code?.toLowerCase().split(/[-_]/)[0];
    const match = SUPPORTED_LOCALES.find((l) => l === base);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}
