import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button, Screen, SwitchRow } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { activeGuest } from '@/features/stories/progress';
import { arrivedGuests } from '@/features/town/catalog';
import {
  useSettingsStore,
  type SupportedLocale,
  type ThemePreference,
} from '@/features/settings/settingsStore';
import { useTheme } from '@/theme';

const LANGUAGE_LABELS: Record<SupportedLocale, string> = { en: 'English', tr: 'Türkçe' };
const SHOW_DEV_TOOLS = process.env.EXPO_PUBLIC_SHOW_DEV_TOOLS !== 'false';

export default function Settings() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const { locale, theme, haptics, setLocale, setTheme, toggle } = useSettingsStore();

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
      <SwitchRow
        label={t('settings.haptics')}
        value={haptics}
        onValueChange={() => toggle('haptics')}
      />
      <Button
        variant="secondary"
        label={t('settings.privacy')}
        onPress={() => router.push('/consent')}
      />
      {SHOW_DEV_TOOLS && (
        <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
          <AppText variant="caption" muted>
            {t('settings.devTools')}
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
          <Button
            testID="dev-page"
            variant="secondary"
            label={t('dev.page')}
            onPress={() => {
              const st = useBrewStore.getState();
              const g = activeGuest(
                arrivedGuests(st.buildings.map((b) => b.type)),
                st.chosenGuest,
                st.storyProgress,
              );
              if (g) {
                useBrewStore.setState({
                  storyProgress: { ...st.storyProgress, [g]: (st.storyProgress[g] ?? 0) + 1 },
                });
              }
            }}
          />
          <Button
            testID="dev-grant"
            variant="secondary"
            label={t('dev.grant')}
            onPress={() => {
              const r = useBrewStore.getState().resources;
              useBrewStore.setState({
                resources: {
                  leaves: r.leaves + 100,
                  brick: r.brick + 5,
                  wood: r.wood + 5,
                  seed: r.seed + 5,
                  fabric: r.fabric + 5,
                },
              });
            }}
          />
        </View>
      )}
    </Screen>
  );
}
