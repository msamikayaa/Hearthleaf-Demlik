import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { useTheme } from '@/theme';
import { useBrewStore } from '../brewStore';
import { cancelReady } from '../notifications';
import { replanReadyNotifications } from '../replan';
import { formatClock } from '../useBrewLifecycle';
import { SamovarArt } from './SamovarArt';

/** Between chain rounds: a short break that ends by itself. */
export function ChainBreakView() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const chain = useBrewStore((s) => s.chain);
  const evaluate = useBrewStore((s) => s.evaluate);
  const breakRemainingMs = useBrewStore((s) => s.breakRemainingMs);
  const skipBreak = useBrewStore((s) => s.skipBreak);
  const endChain = useBrewStore((s) => s.endChain);
  const [left, setLeft] = useState(breakRemainingMs());

  useEffect(() => {
    const id = setInterval(() => {
      evaluate();
      setLeft(breakRemainingMs());
    }, 1000);
    return () => clearInterval(id);
  }, [evaluate, breakRemainingMs]);

  if (!chain) return null;
  const nextRound = chain.done + 1;
  return (
    <View style={{ alignItems: 'center', gap: spacing.lg }} testID="chain-break">
      <SamovarArt progress={0} teaColor={colors.tea} steaming={false} size={160} />
      <AppText variant="headline" accessibilityRole="header">
        {t('brew.break.title')}
      </AppText>
      <AppText
        variant="display"
        accessibilityRole="timer"
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {formatClock(left)}
      </AppText>
      <AppText muted style={{ textAlign: 'center' }}>
        {t('brew.break.body')}
      </AppText>
      <AppText style={{ textAlign: 'center' }}>
        {t('brew.break.next', {
          round: nextRound,
          rounds: chain.rounds,
          time: formatClock(left),
        })}
      </AppText>
      <View style={{ gap: spacing.sm, width: '100%' }}>
        <Button
          testID="chain-skip"
          label={t('brew.break.skip')}
          onPress={() => {
            skipBreak();
            void replanReadyNotifications();
          }}
        />
        <Button
          testID="chain-end"
          variant="secondary"
          label={t('brew.break.end')}
          onPress={() => {
            endChain();
            void cancelReady();
          }}
        />
      </View>
    </View>
  );
}
