import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button, Screen } from '@/components/ui';
import {
  useSettingsStore,
  type SupportedLocale,
  type ThemePreference,
} from '@/features/settings/settingsStore';
import { useTheme } from '@/theme';

const LANGUAGE_LABELS: Record<SupportedLocale, string> = { en: 'English', tr: 'Türkçe' };

export default function Settings() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const { locale, theme, setLocale, setTheme } = useSettingsStore();

  const themeOptions: { value: ThemePreference; label: string }[] = [
    { value: 'system', label: t('settings.themeSystem') },
    { value: 'light', label: t('settings.themeLight') },
    { value: 'dark', label: t('settings.themeDark') },
  ];

  return (
    <Screen>
      <AppText variant="title" accessibilityRole="header">
        {t('settings.language')}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Button
          label={t('settings.languageSystem')}
          variant={locale === undefined ? 'primary' : 'secondary'}
          accessibilityState={{ selected: locale === undefined }}
          onPress={() => setLocale(undefined)}
        />
        {(Object.keys(LANGUAGE_LABELS) as SupportedLocale[]).map((l) => (
          <Button
            key={l}
            label={LANGUAGE_LABELS[l]}
            variant={locale === l ? 'primary' : 'secondary'}
            accessibilityState={{ selected: locale === l }}
            onPress={() => setLocale(l)}
          />
        ))}
      </View>
      <AppText variant="title" accessibilityRole="header">
        {t('settings.theme')}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {themeOptions.map((o) => (
          <Button
            key={o.value}
            label={o.label}
            variant={theme === o.value ? 'primary' : 'secondary'}
            accessibilityState={{ selected: theme === o.value }}
            onPress={() => setTheme(o.value)}
          />
        ))}
      </View>
      <Button
        variant="secondary"
        label={t('settings.privacy')}
        onPress={() => router.push('/consent')}
      />
    </Screen>
  );
}
