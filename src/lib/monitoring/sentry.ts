import * as Sentry from '@sentry/react-native';

import { useSettingsStore } from '@/features/settings/settingsStore';

let started = false;

/**
 * Starts crash reporting only after the user opted in. No PII: default PII
 * collection is off and user identity is never set.
 */
export function initCrashReportingIfAllowed() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (started || !dsn) return;
  if (!useSettingsStore.getState().consent.crashReports) return;
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    environment: process.env.APP_ENV ?? 'development',
    tracesSampleRate: 0.1,
  });
  started = true;
}
