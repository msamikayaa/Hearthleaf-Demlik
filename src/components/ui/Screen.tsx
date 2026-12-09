import type { PropsWithChildren } from 'react';
import { ScrollView, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

type ScreenProps = PropsWithChildren<{ scroll?: boolean; contentStyle?: ViewStyle }>;

/** Safe-area screen with theme background and a readable max width on tablets. */
export function Screen({ children, scroll = true, contentStyle }: ScreenProps) {
  const { colors, spacing } = useTheme();
  const inner: ViewStyle = {
    padding: spacing.xl,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    ...contentStyle,
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      {scroll ? (
        <ScrollView contentContainerStyle={inner}>{children}</ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </SafeAreaView>
  );
}
