import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Screen, SwitchRow } from '@/components/ui';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { syncAnalyticsConsent, track } from '@/lib/analytics';
import { initCrashReportingIfAllowed } from '@/lib/monitoring/sentry';

/** First-run privacy choice. Both options default to off (opt-in, GDPR/KVKK). */
export default function Consent() {
  const { t } = useTranslation();
  const stored = useSettingsStore((s) => s.consent);
  const setConsent = useSettingsStore((s) => s.setConsent);
  const [analytics, setAnalytics] = useState(stored.analytics);
  const [crashReports, setCrashReports] = useState(stored.crashReports);

  return (
    <Screen>
      <AppText>{t('consent.body')}</AppText>
      <SwitchRow label={t('consent.analytics')} value={analytics} onValueChange={setAnalytics} />
      <SwitchRow
        label={t('consent.crashReports')}
        value={crashReports}
        onValueChange={setCrashReports}
      />
      <Button
        label={t('consent.save')}
        onPress={() => {
          setConsent({ analytics, crashReports });
          syncAnalyticsConsent();
          initCrashReportingIfAllowed();
          track({ name: 'consent_decided', props: { analytics, crash_reports: crashReports } });
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
    </Screen>
  );
}
