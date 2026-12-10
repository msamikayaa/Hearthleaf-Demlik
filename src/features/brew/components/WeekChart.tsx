import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { useTheme } from '@/theme';
import { useBrewStore } from '../brewStore';
import { lastSevenDays } from '../stats';

const BAR_HEIGHT = 72;

/** Seven-day phone-free minutes. Plain views so every bar is readable aloud. */
export function WeekChart() {
  const { t, i18n } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const history = useBrewStore((s) => s.history);
  const bars = useMemo(() => lastSevenDays(history, new Date()), [history]);
  const max = Math.max(25, ...bars.map((b) => b.minutes));
  const fmt = new Intl.DateTimeFormat(i18n.language, { weekday: 'short' });
  return (
    <View
      style={{
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.sm,
      }}
    >
      <AppText variant="caption" muted accessibilityRole="header">
        {t('stats.weekChart')}
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs }}>
        {bars.map((b) => {
          const label = fmt.format(new Date(`${b.day}T12:00:00`));
          return (
            <View
              key={b.day}
              accessible
              accessibilityLabel={`${label}: ${t('stats.minutesShort', { count: b.minutes })}`}
              style={{ flex: 1, alignItems: 'center', gap: spacing.xs }}
            >
              <View style={{ height: BAR_HEIGHT, width: '70%', justifyContent: 'flex-end' }}>
                <View
                  style={{
                    height: Math.max(3, Math.round((b.minutes / max) * BAR_HEIGHT)),
                    borderRadius: 4,
                    backgroundColor: b.completed ? colors.tea : colors.border,
                  }}
                />
              </View>
              <AppText variant="caption" muted>
                {label}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}
