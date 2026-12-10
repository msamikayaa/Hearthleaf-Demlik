import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { syncAnalyticsConsent, track } from '@/lib/analytics';
import { initI18n } from '@/lib/i18n';
import { initCrashReportingIfAllowed } from '@/lib/monitoring/sentry';
import { useBrewLifecycle } from '@/features/brew/useBrewLifecycle';
import { ThemeProvider, useTheme } from '@/theme';

initI18n();

function ThemedStack() {
  const { colors, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="story/[guest]" options={{ title: '' }} />
        <Stack.Screen name="brew" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="consent" options={{ title: t('consent.title') }} />
        <Stack.Screen name="dev/town-stress" options={{ title: t('dev.townStress.title') }} />
        <Stack.Screen name="dev/focus-probe" options={{ title: t('dev.focusProbe.title') }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  useBrewLifecycle();

  useEffect(() => {
    initCrashReportingIfAllowed();
    syncAnalyticsConsent();
    track({ name: 'app_opened' });
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <ThemedStack />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
