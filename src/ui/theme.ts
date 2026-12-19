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
  danger: string;
  hard: string;
  good: string;
  easy: string;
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
      textMuted: '#74665D',
      accent: '#C88A55',
      accentStrong: '#3E2F26',
      danger: '#B05442',
      hard: '#C88A55',
      good: '#6C805D',
      easy: '#4E6B82',
    },
  },
  dark: {
    scheme: 'dark',
    colors: {
      bg: '#1C1816',
      surface: '#26211E',
      surfaceMuted: '#332E2B',
      border: '#3A322D',
      text: '#F5EFE8',
      textMuted: '#B0A39A',
      accent: '#D49B6A',
      accentStrong: '#EFE6DC',
      danger: '#D97967',
      hard: '#D49B6A',
      good: '#8EA47D',
      easy: '#7294AE',
    },
  },
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? themes.dark : themes.light;
}
