import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button, Screen } from '@/components/ui';
import { useFocusSignals } from '@/features/session/useFocusSignals';
import { useTheme } from '@/theme';

export default function FocusProbe() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { available, entries, clear } = useFocusSignals();
  const first = entries[0]?.signal.atMs ?? 0;

  return (
    <Screen>
      <AppText muted>{t('dev.focusProbe.description')}</AppText>
      {!available && (
        <AppText style={{ color: colors.danger }}>{t('dev.focusProbe.nativeMissing')}</AppText>
      )}
      <Button variant="secondary" label={t('dev.focusProbe.clear')} onPress={clear} />
      {entries.length === 0 && <AppText muted>{t('dev.focusProbe.empty')}</AppText>}
      {entries
        .slice()
        .reverse()
        .map((e, i) => (
          <View
            key={`${e.signal.atMs}-${i}`}
            style={{
              padding: spacing.md,
              borderRadius: radius.md,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              gap: spacing.xxs,
            }}
          >
            <AppText>{`+${((e.signal.atMs - first) / 1000).toFixed(2)}s  ${e.signal.type}`}</AppText>
            {e.outcome && (
              <AppText style={{ color: e.outcome.bitter ? colors.danger : colors.leaf }}>
                {`${t(`dev.focusProbe.classification.${e.outcome.classification}`)} · ${(
                  e.outcome.awayMs / 1000
                ).toFixed(1)}s${e.outcome.bitter ? ' · bitter' : ''}`}
              </AppText>
            )}
          </View>
        ))}
    </Screen>
  );
}
