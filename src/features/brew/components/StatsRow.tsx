import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { useTheme } from '@/theme';
import { useBrewStore } from '../brewStore';
import { computeStats } from '../stats';

export function StatsRow() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const history = useBrewStore((s) => s.history);
  const stats = useMemo(() => computeStats(history, new Date()), [history]);
  const items = [
    { label: t('stats.today'), value: t('stats.minutesShort', { count: stats.todayMinutes }) },
    { label: t('stats.week'), value: t('stats.minutesShort', { count: stats.weekMinutes }) },
    { label: t('stats.streak'), value: t('stats.days', { count: stats.currentStreak }) },
  ];
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      {items.map((it) => (
        <View
          key={it.label}
          accessible
          accessibilityLabel={`${it.label}: ${it.value}`}
          style={{
            flex: 1,
            padding: spacing.md,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <AppText variant="caption" muted>
            {it.label}
          </AppText>
          <AppText variant="title">{it.value}</AppText>
        </View>
      ))}
    </View>
  );
}
