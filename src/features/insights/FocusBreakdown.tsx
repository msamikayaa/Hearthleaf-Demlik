import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { minutesByIntent } from '@/features/brew/intents';
import { useTheme } from '@/theme';

/** Horizontal bars: phone-free minutes per intention, last 30 days. */
export function FocusBreakdown() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const history = useBrewStore((s) => s.history);
  const rows = useMemo(() => minutesByIntent(history, new Date()), [history]);
  const labelled = rows.some((r) => r.intent !== null);
  const max = Math.max(1, ...rows.map((r) => r.minutes));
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
      <AppText style={{ fontWeight: '600' }}>{t('journal.focusTitle')}</AppText>
      {!labelled ? (
        <AppText muted>{t('journal.focusEmpty')}</AppText>
      ) : (
        rows.map((r) => {
          const label = r.intent ? t(`intents.${r.intent}`) : t('intents.none');
          return (
            <View
              key={r.intent ?? 'none'}
              accessible
              accessibilityLabel={`${label}: ${t('stats.minutesShort', { count: r.minutes })}`}
              style={{ gap: 2 }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText variant="caption">{label}</AppText>
                <AppText variant="caption" muted>
                  {t('stats.minutesShort', { count: r.minutes })}
                </AppText>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border }}>
                <View
                  style={{
                    height: 8,
                    borderRadius: 4,
                    width: `${Math.round((r.minutes / max) * 100)}%`,
                    backgroundColor: r.intent ? colors.tea : colors.textMuted,
                  }}
                />
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}
