import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { minTouchTarget, useTheme } from '@/theme';

export type Choice<T extends string | number> = { id: T; label: string; testID?: string };

type Props<T extends string | number> = {
  /** Visible caption above the chips. */
  label?: string;
  /** Screen reader name of the group when there is no visible caption. */
  groupLabel?: string;
  choices: readonly Choice<T>[];
  value: T;
  onChange: (v: T) => void;
};

/** A row of single-choice chips (brew type, chain rounds, night length). */
export function ChoiceChips<T extends string | number>({
  label,
  groupLabel,
  choices,
  value,
  onChange,
}: Props<T>) {
  const { colors, spacing, radius } = useTheme();
  const haptics = useSettingsStore((s) => s.haptics);
  return (
    <View
      style={{ gap: spacing.xs }}
      accessibilityRole="radiogroup"
      accessibilityLabel={label ?? groupLabel}
    >
      {label && (
        <AppText variant="caption" muted>
          {label}
        </AppText>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        {choices.map((c) => {
          const selected = c.id === value;
          return (
            <Pressable
              key={String(c.id)}
              testID={c.testID}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={c.label}
              onPress={() => {
                if (haptics) void Haptics.selectionAsync();
                onChange(c.id);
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
              <AppText
                style={{ color: selected ? colors.onPrimary : colors.text, fontWeight: '500' }}
              >
                {c.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
