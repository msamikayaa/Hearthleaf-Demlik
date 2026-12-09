import { useTranslation } from 'react-i18next';
import { View, useWindowDimensions } from 'react-native';

import { AppText, Screen } from '@/components/ui';
import {
  ALL_BLENDS,
  BASE_BLENDS,
  SEASONAL_BLENDS,
  blendColor,
  type BlendId,
} from '@/features/brew/blends';
import { useBrewStore } from '@/features/brew/brewStore';
import { tabletBreakpoint, useTheme } from '@/theme';

function hintFor(id: BlendId): 'short' | 'steady' | 'long' | 'special' {
  for (const part of Object.values(BASE_BLENDS)) {
    for (const [band, b] of Object.entries(part)) if (b === id) return band as 'short';
  }
  if (Object.values(SEASONAL_BLENDS).some((s) => s.day === id || s.night === id)) return 'long';
  return 'special';
}

export default function Journal() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { width } = useWindowDimensions();
  const journal = useBrewStore((s) => s.journal);
  const history = useBrewStore((s) => s.history);
  const found = ALL_BLENDS.filter((b) => journal[b]).length;
  const columns = width >= tabletBreakpoint ? 3 : 2;

  return (
    <Screen>
      <AppText variant="headline" accessibilityRole="header">
        {t('journal.title')}
      </AppText>
      <AppText muted>{t('journal.progress', { found, total: ALL_BLENDS.length })}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {ALL_BLENDS.map((id) => {
          const entry = journal[id];
          return (
            <View
              key={id}
              accessible
              accessibilityLabel={entry ? t(`blends.${id}.name`) : t('journal.locked')}
              style={{
                width: `${100 / columns - 2}%`,
                flexGrow: 1,
                padding: spacing.md,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                opacity: entry ? 1 : 0.6,
                gap: spacing.xs,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: entry ? blendColor(id) : colors.border,
                }}
              />
              <AppText style={{ fontWeight: '500' }}>
                {entry ? t(`blends.${id}.name`) : t('journal.locked')}
              </AppText>
              <AppText variant="caption" muted>
                {entry
                  ? t('journal.brewedTimes', { count: entry.count })
                  : t(`journal.hint.${hintFor(id)}`)}
              </AppText>
            </View>
          );
        })}
      </View>
      <AppText variant="title" accessibilityRole="header">
        {t('journal.history')}
      </AppText>
      {history.length === 0 ? (
        <AppText muted>{t('journal.empty')}</AppText>
      ) : (
        history.slice(0, 10).map((h) => (
          <View
            key={h.id}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingVertical: spacing.sm,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <AppText>{h.blend ? t(`blends.${h.blend}.name`) : t('result.cancelled')}</AppText>
            <AppText muted>
              {`${new Date(h.startedAt).toLocaleDateString()} · ${t('stats.minutesShort', { count: h.minutes })}`}
            </AppText>
          </View>
        ))
      )}
    </Screen>
  );
}
