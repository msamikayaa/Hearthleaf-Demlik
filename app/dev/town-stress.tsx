import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, useWindowDimensions } from 'react-native';

import { AppText, Button, SwitchRow } from '@/components/ui';
import { useFpsMeter } from '@/features/perf/useFpsMeter';
import { GRID_SIZE } from '@/features/town/iso';
import { TownStressScene } from '@/features/town/stress/TownStressScene';
import { useTheme } from '@/theme';

export default function TownStress() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const { height } = useWindowDimensions();
  const [animate, setAnimate] = useState(false);
  const { snapshot, reset } = useFpsMeter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TownStressScene animate={animate} height={height * 0.62} />
      <View style={{ padding: spacing.lg, gap: spacing.sm }}>
        <AppText variant="caption" muted>
          {t('dev.townStress.description')}
        </AppText>
        <AppText variant="title" accessibilityLiveRegion="polite">
          {t('dev.townStress.fps', {
            fps: snapshot.fps.toFixed(1),
            worst: snapshot.worstMs.toFixed(1),
          })}
        </AppText>
        <AppText variant="caption" muted>
          {`jank ${snapshot.jankPct.toFixed(1)}% · ${snapshot.frames} frames · `}
          {t('dev.townStress.sprites', { count: GRID_SIZE * GRID_SIZE * 2 })}
        </AppText>
        <SwitchRow label={t('dev.townStress.animate')} value={animate} onValueChange={setAnimate} />
        <Button variant="secondary" label={t('dev.townStress.reset')} onPress={reset} />
      </View>
    </View>
  );
}
