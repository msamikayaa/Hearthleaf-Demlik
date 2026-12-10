/**
 * Single source of design tokens. Every colour, spacing, radius and type value
 * used by the UI must come from here so that themes (and future cosmetic
 * culture packs) can swap them in one place.
 */

export type ColorScheme = 'light' | 'dark';

export type Palette = {
  background: string;
  surface: string;
  surfaceRaised: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  accent: string;
  leaf: string;
  border: string;
  danger: string;
  tea: string;
  steam: string;
};

export const palettes: Record<ColorScheme, Palette> = {
  light: {
    background: '#F6EFE4',
    surface: '#FFF9F0',
    surfaceRaised: '#FFFFFF',
    text: '#2B211B',
    textMuted: '#6B5A4D',
    primary: '#7A4A2A',
    onPrimary: '#FFF9F0',
    accent: '#9A5B14',
    leaf: '#4F6B41',
    border: '#E2D5C3',
    danger: '#A3361F',
    tea: '#B5652B',
    steam: '#FFFFFF',
  },
  dark: {
    background: '#1C1713',
    surface: '#26201B',
    surfaceRaised: '#312923',
    text: '#F3E9DC',
    textMuted: '#C2B2A2',
    primary: '#E0A773',
    onPrimary: '#1C1713',
    accent: '#E8B064',
    leaf: '#9DBB86',
    border: '#3D332B',
    danger: '#F08A6E',
    tea: '#C9783A',
    steam: '#F3E9DC',
  },
};

/**
 * Gece demi (night brew) palette: very dark and low-glare, still WCAG AA.
 * Used only while a night brew runs; not a user-selectable theme.
 */
export const nightPalette: Palette = {
  background: '#0A0807',
  surface: '#14100D',
  surfaceRaised: '#1B1612',
  text: '#B9A895',
  textMuted: '#8F8070',
  primary: '#5E4430',
  onPrimary: '#E6D6C3',
  accent: '#B08A5A',
  leaf: '#6E8560',
  border: '#2A221C',
  danger: '#C0705A',
  tea: '#7A4A26',
  steam: '#8F8070',
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
} as const;

export const typography = {
  family: {
    // System fonts for now; a warm humanist face can be dropped in later.
    regular: undefined,
    medium: undefined,
  },
  size: {
    caption: 13,
    body: 16,
    title: 20,
    headline: 28,
    display: 40,
  },
  lineHeight: {
    caption: 18,
    body: 22,
    title: 26,
    headline: 34,
    display: 46,
  },
  weight: {
    regular: '400',
    medium: '500',
    bold: '700',
  },
} as const;

/** Minimum touch target (WCAG / platform guidance). */
export const minTouchTarget = 44;

/** Breakpoint (dp) from which tablet two-column layouts are used. */
export const tabletBreakpoint = 768;

export type Theme = {
  scheme: ColorScheme;
  colors: Palette;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
};

export function buildTheme(scheme: ColorScheme): Theme {
  return { scheme, colors: palettes[scheme], spacing, radius, typography };
}
