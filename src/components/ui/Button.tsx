import * as Haptics from 'expo-haptics';
import { Pressable, type PressableProps } from 'react-native';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { minTouchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: 'primary' | 'secondary';
};

export function Button({ label, variant = 'primary', onPress, style, ...rest }: ButtonProps) {
  const { colors, radius, spacing } = useTheme();
  const haptics = useSettingsStore((s) => s.haptics);
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={(e) => {
        if (haptics) void Haptics.selectionAsync();
        onPress?.(e);
      }}
      style={(state) => [
        {
          minHeight: minTouchTarget,
          minWidth: minTouchTarget,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primary ? colors.primary : colors.surface,
          borderWidth: primary ? 0 : 1,
          borderColor: colors.border,
          opacity: state.pressed ? 0.85 : 1,
        },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      <AppText style={{ color: primary ? colors.onPrimary : colors.text, fontWeight: '500' }}>
        {label}
      </AppText>
    </Pressable>
  );
}
