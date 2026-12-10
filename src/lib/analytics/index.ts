import PostHog from 'posthog-react-native';

import { useSettingsStore } from '@/features/settings/settingsStore';
import type { AnalyticsEvent } from './events';

let client: PostHog | null = null;

function getClient(): PostHog | null {
  const key = process.env.EXPO_PUBLIC_POSTHOG_KEY;
  if (!key) return null;
  if (!client) {
    client = new PostHog(key, {
      host: process.env.EXPO_PUBLIC_POSTHOG_HOST,
      defaultOptIn: false,
      personProfiles: 'never',
      captureAppLifecycleEvents: false,
    });
  }
  return client;
}

/** Applies the stored consent to the analytics SDK. Safe to call repeatedly. */
export function syncAnalyticsConsent() {
  const c = getClient();
  if (!c) return;
  const { analytics } = useSettingsStore.getState().consent;
  void (analytics ? c.optIn() : c.optOut());
}

export function track(event: AnalyticsEvent) {
  if (!useSettingsStore.getState().consent.analytics) return;
  const c = getClient();
  if (!c) return;
  c.capture(event.name, 'props' in event ? event.props : undefined);
}

export { minutesBucket } from './events';

/** Forget the anonymous install id (used by "Delete my data"). */
export function resetAnalytics() {
  client?.reset();
  void client?.optOut();
}
