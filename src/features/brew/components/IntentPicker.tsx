import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { minTouchTarget, useTheme } from '@/theme';
import { INTENTS, type IntentId } from '../intents';

type Props = { value: IntentId | null; onChange: (v: IntentId | null) => void };

/** Optional label for a brew. Tap the selected chip again to clear it. */
export function IntentPicker({ value, onChange }: Props) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const haptics = useSettingsStore((s) => s.haptics);
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="caption" muted>
        {t('intents.title')}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        {INTENTS.map((id) => {
          const selected = value === id;
          return (
            <Pressable
              key={id}
              testID={`intent-${id}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t(`intents.${id}`)}
              onPress={() => {
                if (haptics) void Haptics.selectionAsync();
                onChange(selected ? null : id);
              }}
              style={{
                minHeight: minTouchTarget,
                paddingHorizontal: spacing.md,
                justifyContent: 'center',
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: selected ? colors.accent : colors.border,
                backgroundColor: selected ? colors.surface : 'transparent',
              }}
            >
              <AppText style={{ color: selected ? colors.accent : colors.text }}>
                {t(`intents.${id}`)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
