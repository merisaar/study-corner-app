import { useColorScheme } from 'react-native';

export type ColorScheme = 'light' | 'dark';

export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentStrong: string;
};

export type Theme = {
  scheme: ColorScheme;
  colors: ThemeColors;
};

// Token values come from docs/DESIGN.md; components must read them from here.
export const themes: Record<ColorScheme, Theme> = {
  light: {
    scheme: 'light',
    colors: {
      bg: '#FAF6F0',
      surface: '#FFFFFF',
      surfaceMuted: '#F2EBE1',
      border: '#E3D8CA',
      text: '#2C221E',
      textMuted: '#7A6B5D',
      accent: '#C88A55',
      accentStrong: '#3E2F26',
    },
  },
  dark: {
    scheme: 'dark',
    colors: {
      bg: '#1C1917',
      surface: '#292524',
      surfaceMuted: '#332E2B',
      border: '#443D38',
      text: '#F5EFE8',
      textMuted: '#B5A698',
      accent: '#DCA06B',
      accentStrong: '#EFE6DC',
    },
  },
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? themes.dark : themes.light;
}
