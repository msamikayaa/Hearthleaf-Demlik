import { Tabs } from 'expo-router/tabs';
import { useTranslation } from 'react-i18next';

import { TabIcon, type TabIconName } from '@/components/ui/TabIcon';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const icon = (name: TabIconName) =>
    function TabBarIcon({ color }: { color: unknown }) {
      return <TabIcon name={name} color={String(color)} />;
    };
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.brew'), tabBarIcon: icon('brew') }} />
      <Tabs.Screen
        name="village"
        options={{ title: t('tabs.village'), tabBarIcon: icon('village') }}
      />
      <Tabs.Screen
        name="journal"
        options={{ title: t('tabs.journal'), tabBarIcon: icon('journal') }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: t('tabs.settings'), tabBarIcon: icon('settings') }}
      />
    </Tabs>
  );
}
