import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { useTheme } from '@/theme';
import { blendColor, resolveBlend } from '../blends';
import { useBrewStore } from '../brewStore';
import { dayPartOf, seasonOf } from '../calendar';
import { cancelReady } from '../notifications';
import { AMBIENT_VOLUME, nightVolume, useAmbient } from '../useAmbient';
import { formatClock } from '../useBrewLifecycle';
import { SamovarArt } from './SamovarArt';

export function BrewingView() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const active = useBrewStore((s) => s.active);
  const history = useBrewStore((s) => s.history);
  const evaluate = useBrewStore((s) => s.evaluate);
  const remainingMs = useBrewStore((s) => s.remainingMs);
  const cancel = useBrewStore((s) => s.cancel);
  const [remaining, setRemaining] = useState(remainingMs());
  const chain = useBrewStore((s) => s.chain);
  const [confirming, setConfirming] = useState(false);
  const night = active?.mode === 'night';
  const elapsed = active ? active.plannedMin * 60_000 - remaining : 0;
  useAmbient(active !== null, night ? nightVolume(elapsed) : AMBIENT_VOLUME);

  useEffect(() => {
    const id = setInterval(() => {
      evaluate();
      setRemaining(remainingMs());
    }, 1000);
    return () => clearInterval(id);
  }, [evaluate, remainingMs]);

  if (!active) return null;
  const total = active.plannedMin * 60_000;
  const progress = 1 - remaining / total;
  const startedAt = new Date(active.startedAt);
  const predicted = resolveBlend({
    minutes: active.plannedMin,
    result: 'completed',
    dayPart: dayPartOf(startedAt),
    season: seasonOf(startedAt),
    isFirstEver: !history.some((h) => h.result === 'completed'),
  });

  return (
    <View style={{ alignItems: 'center', gap: spacing.lg }}>
      <SamovarArt
        progress={progress}
        teaColor={blendColor(predicted ?? 'afternoon_rize')}
        steaming={!night}
      />
      <AppText
        variant="display"
        accessibilityRole="timer"
        accessibilityLabel={t('brew.remaining', { time: formatClock(remaining) })}
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {formatClock(remaining)}
      </AppText>
      <AppText muted style={{ textAlign: 'center' }}>
        {t(night ? 'brew.nightPutDown' : 'brew.putDown')}
      </AppText>
      {predicted && (
        <AppText variant="caption" muted>
          {t('brew.predicted', { blend: t(`blends.${predicted}.name`) })}
        </AppText>
      )}
      {confirming ? (
        <View style={{ gap: spacing.sm, width: '100%' }}>
          <AppText style={{ textAlign: 'center' }}>{t('brew.cancelConfirm')}</AppText>
          <Button
            testID="brew-cancel-confirm"
            label={t('brew.cancelYes')}
            variant="secondary"
            onPress={() => {
              void cancelReady();
              cancel();
              setConfirming(false);
            }}
          />
          <Button label={t('brew.cancelNo')} onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <Button
          testID="brew-cancel"
          label={t('brew.cancel')}
          variant="secondary"
          onPress={() => setConfirming(true)}
        />
      )}
      {active.chainRound && chain && (
        <AppText variant="caption" muted testID="chain-round">
          {t('brew.chainRound', { round: active.chainRound, rounds: chain.rounds })}
        </AppText>
      )}
    </View>
  );
}
