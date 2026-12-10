import { useTranslation } from 'react-i18next';
import { View, useWindowDimensions } from 'react-native';

import { AppText } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { tabletBreakpoint, useTheme } from '@/theme';
import { BADGES } from './badges';

export function BadgeGrid() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { width } = useWindowDimensions();
  const earned = useBrewStore((s) => s.badges);
  const columns = width >= tabletBreakpoint ? 4 : 2;
  const count = BADGES.filter((b) => earned[b]).length;
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText muted>{t('journal.badgesProgress', { count, total: BADGES.length })}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {BADGES.map((id) => {
          const got = !!earned[id];
          return (
            <View
              key={id}
              testID={`badge-${id}`}
              accessible
              accessibilityLabel={`${t(`badges.${id}.name`)}. ${t(`badges.${id}.how`)}${got ? '' : `. ${t('journal.badgeLocked')}`}`}
              style={{
                width: `${100 / columns - 2}%`,
                flexGrow: 1,
                padding: spacing.sm,
                borderRadius: radius.md,
                borderWidth: got ? 2 : 1,
                borderColor: got ? colors.accent : colors.border,
                backgroundColor: colors.surface,
                opacity: got ? 1 : 0.55,
                gap: 2,
              }}
            >
              <AppText
                style={{ fontWeight: '600' }}
              >{`${got ? '★' : '☆'} ${t(`badges.${id}.name`)}`}</AppText>
              <AppText variant="caption" muted>
                {t(`badges.${id}.how`)}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}
