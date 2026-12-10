import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { buildTheme, nightPalette, type ColorScheme, type Theme } from './tokens';

const ThemeContext = createContext<Theme>(buildTheme('light'));

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const preference = useSettingsStore((s) => s.theme);
  const scheme: ColorScheme =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const theme = useMemo(() => buildTheme(scheme), [scheme]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

const NIGHT_THEME: Theme = { ...buildTheme('dark'), colors: nightPalette };

/** Forces the dim night palette for its children (gece demi). */
export function NightThemeProvider({ children }: PropsWithChildren) {
  return <ThemeContext.Provider value={NIGHT_THEME}>{children}</ThemeContext.Provider>;
}
