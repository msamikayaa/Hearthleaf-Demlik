import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { gameDayKey } from '@/features/brew/calendar';
import { useTheme } from '@/theme';
import { festivalOn } from './festivals';

/** Shown on the Brew screen on festival days. */
export function FestivalCard() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const id = festivalOn(gameDayKey(new Date()));
  if (!id) return null;
  const name = t(`festivals.${id}.name`);
  return (
    <View
      accessible
      testID="festival-card"
      style={{
        padding: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        borderWidth: 2,
        borderColor: colors.accent,
        gap: spacing.xs,
      }}
    >
      <AppText variant="title">{t('brew.festivalToday', { name })}</AppText>
      <AppText>{t(`festivals.${id}.line`)}</AppText>
      <AppText variant="caption" muted>
        {t('brew.festivalGift')}
      </AppText>
    </View>
  );
}
