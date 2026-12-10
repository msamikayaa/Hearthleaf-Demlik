import { Switch, View } from 'react-native';

import { minTouchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';

type SwitchRowProps = {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  testID?: string;
};

export function SwitchRow({ label, value, onValueChange, testID }: SwitchRowProps) {
  const { colors, spacing } = useTheme();
  return (
    <View
      style={{
        minHeight: minTouchTarget,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
      }}
    >
      <AppText style={{ flex: 1 }}>{label}</AppText>
      <Switch
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.leaf, false: colors.border }}
      />
    </View>
  );
}
