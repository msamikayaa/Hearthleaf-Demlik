import { Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button, Screen } from '@/components/ui';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useTheme } from '@/theme';

const SHOW_DEV_TOOLS = process.env.EXPO_PUBLIC_SHOW_DEV_TOOLS !== 'false';

export default function Home() {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useTheme();
  const consentDecided = useSettingsStore((s) => s.consent.decidedAt !== undefined);

  if (!consentDecided) return <Redirect href="/consent" />;

  return (
    <Screen>
      <AppText variant="headline" accessibilityRole="header">
        {t('home.title')}
      </AppText>
      <AppText muted>{t('home.subtitle')}</AppText>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: spacing.xl,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <AppText>{t('home.comingSoon')}</AppText>
      </View>
      <Button
        variant="secondary"
        label={t('settings.title')}
        onPress={() => router.push('/settings')}
      />
      {SHOW_DEV_TOOLS && (
        <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
          <AppText variant="caption" muted>
            {t('home.devTools')}
          </AppText>
          <Button
            variant="secondary"
            label={t('dev.townStress.title')}
            onPress={() => router.push('/dev/town-stress')}
          />
          <Button
            variant="secondary"
            label={t('dev.focusProbe.title')}
            onPress={() => router.push('/dev/focus-probe')}
          />
        </View>
      )}
    </Screen>
  );
}
