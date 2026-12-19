import { renderHook } from '@testing-library/react-native';
import type { ColorSchemeName } from 'react-native';

import { themes, useTheme } from './theme';

const mockUseColorScheme = jest.fn<ColorSchemeName | null, []>();

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: () => mockUseColorScheme(),
}));

describe('useTheme', () => {
  it('returns the dark theme when the phone is in dark mode', async () => {
    mockUseColorScheme.mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme());

    expect(result.current).toBe(themes.dark);
  });

  it('returns the light theme when the phone is in light mode', async () => {
    mockUseColorScheme.mockReturnValue('light');

    const { result } = await renderHook(() => useTheme());

    expect(result.current).toBe(themes.light);
  });

  it('falls back to the light theme when the phone reports no preference', async () => {
    mockUseColorScheme.mockReturnValue(null);

    const { result } = await renderHook(() => useTheme());

    expect(result.current).toBe(themes.light);
  });
});

describe('themes', () => {
  it('defines the same tokens for light and dark', () => {
    expect(Object.keys(themes.dark.colors)).toEqual(Object.keys(themes.light.colors));
  });
});
