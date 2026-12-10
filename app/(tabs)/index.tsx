import { Redirect } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button, Screen } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { BrewingView } from '@/features/brew/components/BrewingView';
import { DurationPicker } from '@/features/brew/components/DurationPicker';
import { OrderCard } from '@/features/brew/components/OrderCard';
import { ResultModal } from '@/features/brew/components/ResultModal';
import { SamovarArt } from '@/features/brew/components/SamovarArt';
import { StatsRow } from '@/features/brew/components/StatsRow';
import {
  requestNotificationPermission,
  scheduleReady,
  shouldAskNotificationPermission,
} from '@/features/brew/notifications';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { FestivalCard } from '@/features/seasons/FestivalCard';
import { IntentPicker } from '@/features/brew/components/IntentPicker';
import type { IntentId } from '@/features/brew/intents';
import { WeekChart } from '@/features/brew/components/WeekChart';
import { useTheme } from '@/theme';

export default function BrewScreen() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const onboarded = useSettingsStore((s) => s.onboarded);
  const consentDecided = useSettingsStore((s) => s.consent.decidedAt !== undefined);
  const active = useBrewStore((s) => s.active);
  const lastResult = useBrewStore((s) => s.lastResult);
  const start = useBrewStore((s) => s.start);
  const dismissResult = useBrewStore((s) => s.dismissResult);
  const [minutes, setMinutes] = useState(25);
  const [askNotif, setAskNotif] = useState(false);
  const [intent, setIntent] = useState<IntentId | null>(null);

  if (!onboarded) return <Redirect href="/onboarding" />;
  if (!consentDecided) return <Redirect href="/consent" />;

  const begin = async () => {
    start(minutes, intent);
    await scheduleReady(minutes * 60, minutes);
  };

  const onBrew = async () => {
    let ask = false;
    try {
      ask = await shouldAskNotificationPermission();
    } catch (e) {
      console.warn('Notification permission check failed', e);
    }
    if (ask) setAskNotif(true);
    else await begin();
  };

  return (
    <Screen>
      {active ? (
        <BrewingView />
      ) : askNotif ? (
        <View
          style={{
            gap: spacing.md,
            padding: spacing.xl,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
          }}
        >
          <AppText variant="title" accessibilityRole="header">
            {t('brew.notifPermissionTitle')}
          </AppText>
          <AppText>{t('brew.notifPermissionBody')}</AppText>
          <Button
            testID="notif-allow"
            label={t('brew.notifAllow')}
            onPress={async () => {
              await requestNotificationPermission();
              setAskNotif(false);
              await begin();
            }}
          />
          <Button
            variant="secondary"
            label={t('brew.notifSkip')}
            onPress={async () => {
              setAskNotif(false);
              await begin();
            }}
          />
        </View>
      ) : (
        <>
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <SamovarArt progress={0} teaColor={colors.tea} steaming={false} size={200} />
            <AppText variant="headline" accessibilityRole="header" style={{ textAlign: 'center' }}>
              {t('brew.title')}
            </AppText>
            <AppText muted style={{ textAlign: 'center' }}>
              {t('brew.pick')}
            </AppText>
          </View>
          <DurationPicker value={minutes} onChange={setMinutes} />
          <IntentPicker value={intent} onChange={setIntent} />
          <Button testID="brew-start" label={t('brew.start')} onPress={onBrew} />
          <FestivalCard />
          <OrderCard />
          <StatsRow />
          <WeekChart />
        </>
      )}
      {lastResult && <ResultModal record={lastResult} onClose={dismissResult} />}
    </Screen>
  );
}
