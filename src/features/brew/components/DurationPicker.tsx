import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { minTouchTarget, useTheme } from '@/theme';
import { MAX_BREW_MINUTES, MIN_BREW_MINUTES } from '../brewStore';

const PRESETS = [25, 50, 90];

type Props = { value: number; onChange: (minutes: number) => void };

export function DurationPicker({ value, onChange }: Props) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const isCustom = !PRESETS.includes(value);

  const chip = (label: string, selected: boolean, onPress: () => void, a11y?: string) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      accessibilityState={{ selected }}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={{
        minHeight: minTouchTarget,
        minWidth: 64,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: selected ? colors.primary : colors.surface,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
      }}
    >
      <AppText style={{ color: selected ? colors.onPrimary : colors.text, fontWeight: '500' }}>
        {label}
      </AppText>
    </Pressable>
  );

  const step = (delta: number) =>
    onChange(Math.min(MAX_BREW_MINUTES, Math.max(MIN_BREW_MINUTES, value + delta)));

  return (
    <View style={{ gap: spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.sm,
          justifyContent: 'center',
        }}
      >
        {PRESETS.map((m) => chip(t('brew.minutes', { count: m }), value === m, () => onChange(m)))}
        {chip(t('brew.custom'), isCustom, () => onChange(isCustom ? value : 35))}
      </View>
      {isCustom && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.lg,
          }}
        >
          {chip('−5', false, () => step(-5), '-5')}
          <AppText variant="headline" accessibilityLiveRegion="polite">
            {t('brew.minutes', { count: value })}
          </AppText>
          {chip('+5', false, () => step(5), '+5')}
        </View>
      )}
    </View>
  );
}
