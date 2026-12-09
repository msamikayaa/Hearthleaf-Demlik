import { useTranslation } from 'react-i18next';
import { View, useWindowDimensions } from 'react-native';

import { AppText } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { MATERIALS } from '@/features/brew/economy';
import { TownStressScene } from '@/features/town/stress/TownStressScene';
import { useTheme } from '@/theme';

export default function Village() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { height } = useWindowDimensions();
  const resources = useBrewStore((s) => s.resources);
  const items: { key: string; label: string; value: number }[] = [
    { key: 'leaves', label: t('materials.leaves'), value: resources.leaves },
    ...MATERIALS.map((m) => ({ key: m, label: t(`materials.${m}`), value: resources[m] })),
  ];
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TownStressScene animate={false} withBuildings={false} height={height * 0.45} />
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <AppText variant="title" accessibilityRole="header">
          {t('village.store')}
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {items.map((i) => (
            <View
              key={i.key}
              accessible
              accessibilityLabel={`${i.label}: ${i.value}`}
              style={{
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                borderRadius: radius.pill,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <AppText>{`${i.label} · ${i.value}`}</AppText>
            </View>
          ))}
        </View>
        <AppText muted>{t('village.body')}</AppText>
      </View>
    </View>
  );
}
