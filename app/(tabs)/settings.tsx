import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share, View } from 'react-native';
import { SteepFocus } from 'steep-focus';

import { AppText, Button, Screen, SwitchRow } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { activeGuest } from '@/features/stories/progress';
import { arrivedGuests } from '@/features/town/catalog';
import {
  useSettingsStore,
  type SupportedLocale,
  type ThemePreference,
} from '@/features/settings/settingsStore';
import {
  cancelAllNotifications,
  requestNotificationPermission,
} from '@/features/brew/notifications';
import { resyncReminder } from '@/features/brew/useBrewLifecycle';
import { REMINDER_HOURS } from '@/features/reminder/reminder';
import { resetAnalytics } from '@/lib/analytics';
import { exportText } from '@/features/insights/exportText';
import { useTheme } from '@/theme';

const LANGUAGE_LABELS: Record<SupportedLocale, string> = { en: 'English', tr: 'Türkçe' };
const SHOW_DEV_TOOLS = process.env.EXPO_PUBLIC_SHOW_DEV_TOOLS !== 'false';

export default function Settings() {
  const { t, i18n } = useTranslation();
  const ambient = useSettingsStore((s) => s.ambient);
  const setAmbient = useSettingsStore((s) => s.setAmbient);
  const { spacing } = useTheme();
  const { locale, theme, haptics, setLocale, setTheme, toggle } = useSettingsStore();
  const reminderHour = useSettingsStore((s) => s.reminderHour);
  const setReminderHour = useSettingsStore((s) => s.setReminderHour);
  const [reminderDenied, setReminderDenied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const pickReminder = async (hour: number | null) => {
    if (hour !== null && !(await requestNotificationPermission())) {
      setReminderDenied(true);
      setReminderHour(null);
      return;
    }
    setReminderDenied(false);
    setReminderHour(hour);
    resyncReminder();
  };

  const [widgetHint, setWidgetHint] = useState(false);
  const [canPinWidget] = useState(() => {
    try {
      return SteepFocus?.canPinWidget() ?? false;
    } catch {
      return false;
    }
  });

  const deleteEverything = async () => {
    await cancelAllNotifications();
    resetAnalytics();
    useBrewStore.getState().resetAll();
    useSettingsStore.getState().resetSettings();
    setConfirmDelete(false);
    router.replace('/');
  };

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
      <SwitchRow
        testID="reminder-toggle"
        label={t('settings.reminder')}
        value={reminderHour !== null}
        onValueChange={(on) => void pickReminder(on ? REMINDER_HOURS[2] : null)}
      />
      {reminderHour !== null && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {REMINDER_HOURS.map((h) => (
            <Button
              key={h}
              label={t('settings.reminderAt', { hour: `${h}`.padStart(2, '0') })}
              variant={reminderHour === h ? 'primary' : 'secondary'}
              accessibilityState={{ selected: reminderHour === h }}
              onPress={() => void pickReminder(h)}
            />
          ))}
        </View>
      )}
      <AppText variant="caption" muted>
        {reminderDenied ? t('settings.reminderDenied') : t('settings.reminderHint')}
      </AppText>
      <SwitchRow
        testID="ambient-toggle"
        label={t('settings.ambient')}
        value={ambient}
        onValueChange={setAmbient}
      />
      <AppText variant="caption" muted>
        {t('settings.ambientHint')}
      </AppText>
      {canPinWidget && (
        <>
          <Button
            testID="widget-add"
            variant="secondary"
            label={t('settings.widgetAdd')}
            onPress={() => {
              let ok = false;
              try {
                ok = SteepFocus?.requestPinWidget() ?? false;
              } catch (e) {
                console.warn('Widget pin request failed', e);
              }
              if (!ok) setWidgetHint(true);
            }}
          />
          <AppText variant="caption" muted>
            {widgetHint ? t('settings.widgetManual') : t('settings.widgetHint')}
          </AppText>
        </>
      )}
      <Button
        testID="export-journal"
        variant="secondary"
        label={t('settings.export')}
        onPress={() =>
          void Share.share({
            title: t('settings.exportTitle'),
            message: exportText(useBrewStore.getState(), t, i18n.language),
          }).catch(() => {})
        }
      />
      <Button
        variant="secondary"
        label={t('settings.privacy')}
        onPress={() => router.push('/consent')}
      />
      <AppText variant="title" accessibilityRole="header">
        {t('settings.dataTitle')}
      </AppText>
      <AppText muted>{t('settings.dataBody')}</AppText>
      {confirmDelete ? (
        <View style={{ gap: spacing.sm }}>
          <AppText accessibilityLiveRegion="polite">{t('settings.deleteConfirm')}</AppText>
          <Button
            testID="delete-yes"
            variant="secondary"
            label={t('settings.deleteYes')}
            onPress={() => void deleteEverything()}
          />
          <Button label={t('settings.deleteNo')} onPress={() => setConfirmDelete(false)} />
        </View>
      ) : (
        <Button
          testID="delete-data"
          variant="secondary"
          label={t('settings.deleteData')}
          onPress={() => setConfirmDelete(true)}
        />
      )}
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
