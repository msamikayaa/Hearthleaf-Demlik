import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/theme';

type Variant = 'display' | 'headline' | 'title' | 'body' | 'caption';

export type AppTextProps = TextProps & { variant?: Variant; muted?: boolean };

/** Text that follows theme tokens and keeps dynamic type (font scaling) on. */
export function AppText({ variant = 'body', muted, style, ...rest }: AppTextProps) {
  const { colors, typography } = useTheme();
  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={2}
      style={[
        {
          color: muted ? colors.textMuted : colors.text,
          fontSize: typography.size[variant],
          lineHeight: typography.lineHeight[variant],
          fontWeight:
            variant === 'display' || variant === 'headline'
              ? typography.weight.bold
              : typography.weight.regular,
        },
        style,
      ]}
      {...rest}
    />
  );
}
