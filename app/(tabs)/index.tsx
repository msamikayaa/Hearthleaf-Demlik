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
  shouldAskNotificationPermission,
} from '@/features/brew/notifications';
import { replanReadyNotifications } from '@/features/brew/replan';
import { ChainBreakView } from '@/features/brew/components/ChainBreakView';
import { ChoiceChips } from '@/features/brew/components/ChoiceChips';
import { CHAIN_ROUNDS } from '@/features/brew/chain';
import { NIGHT_MINUTES } from '@/features/brew/settle';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { FestivalCard } from '@/features/seasons/FestivalCard';
import { IntentPicker } from '@/features/brew/components/IntentPicker';
import type { IntentId } from '@/features/brew/intents';
import { WeekChart } from '@/features/brew/components/WeekChart';
import { NightThemeProvider, useTheme } from '@/theme';

type Mode = 'focus' | 'chain' | 'night';

export default function BrewScreen() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const onboarded = useSettingsStore((s) => s.onboarded);
  const consentDecided = useSettingsStore((s) => s.consent.decidedAt !== undefined);
  const active = useBrewStore((s) => s.active);
  const lastResult = useBrewStore((s) => s.lastResult);
  const start = useBrewStore((s) => s.start);
  const startNight = useBrewStore((s) => s.startNight);
  const startChain = useBrewStore((s) => s.startChain);
  const onBreak = useBrewStore((s) => !s.active && !!s.chain?.breakStart);
  const dismissResult = useBrewStore((s) => s.dismissResult);
  const [minutes, setMinutes] = useState(25);
  const [askNotif, setAskNotif] = useState(false);
  const [intent, setIntent] = useState<IntentId | null>(null);
  const [mode, setMode] = useState<Mode>('focus');
  const [rounds, setRounds] = useState<number>(4);
  const [nightMin, setNightMin] = useState<number>(30);

  if (!onboarded) return <Redirect href="/onboarding" />;
  if (!consentDecided) return <Redirect href="/consent" />;

  const begin = async () => {
    if (mode === 'night') startNight(nightMin);
    else if (mode === 'chain') startChain(rounds, intent);
    else start(minutes, intent);
    await replanReadyNotifications();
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

  const screen = (
    <Screen>
      {active ? (
        <BrewingView />
      ) : onBreak ? (
        <ChainBreakView />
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
            <SamovarArt progress={0} teaColor={colors.tea} steaming={false} size={150} />
            <AppText variant="headline" accessibilityRole="header" style={{ textAlign: 'center' }}>
              {t('brew.title')}
            </AppText>
            <AppText muted style={{ textAlign: 'center' }}>
              {t('brew.pick')}
            </AppText>
          </View>
          <ChoiceChips<Mode>
            groupLabel={t('brew.modeLabel')}
            value={mode}
            onChange={setMode}
            choices={(['focus', 'chain', 'night'] as const).map((m) => ({
              id: m,
              label: t(`brew.mode.${m}`),
              testID: `mode-${m}`,
            }))}
          />
          <AppText variant="caption" muted>
            {t(`brew.modeHint.${mode}`)}
          </AppText>
          {mode === 'focus' && <DurationPicker value={minutes} onChange={setMinutes} />}
          {mode === 'chain' && (
            <ChoiceChips<number>
              value={rounds}
              onChange={setRounds}
              choices={CHAIN_ROUNDS.map((r) => ({
                id: r,
                label: t('brew.chainRounds', { count: r }),
                testID: `chain-${r}`,
              }))}
            />
          )}
          {mode === 'night' && (
            <>
              <ChoiceChips<number>
                value={nightMin}
                onChange={setNightMin}
                choices={NIGHT_MINUTES.map((m) => ({
                  id: m,
                  label: t('brew.minutes', { count: m }),
                  testID: `night-${m}`,
                }))}
              />
              <AppText variant="caption" muted>
                {t('notifExtra.nightNote')}
              </AppText>
            </>
          )}
          {mode !== 'night' && <IntentPicker value={intent} onChange={setIntent} />}
          <Button
            testID="brew-start"
            label={
              mode === 'chain'
                ? t('brew.chainStart')
                : mode === 'night'
                  ? t('brew.nightStart')
                  : t('brew.start')
            }
            onPress={onBrew}
          />
          <FestivalCard />
          <OrderCard />
          <StatsRow />
          <WeekChart />
        </>
      )}
      {lastResult && <ResultModal record={lastResult} onClose={dismissResult} />}
    </Screen>
  );
  return active?.mode === 'night' ? <NightThemeProvider>{screen}</NightThemeProvider> : screen;
}
