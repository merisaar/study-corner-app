import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  /** `dangerOutline`: an outlined button tinted with `danger`, for destructive menu items. */
  variant?: 'primary' | 'secondary' | 'danger' | 'dangerOutline';
  disabled?: boolean;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  accessibilityHint,
}: Props) {
  const { colors } = useTheme();
  const filled = variant === 'primary' || variant === 'danger';
  const outline = variant === 'dangerOutline' ? colors.danger : colors.border;
  const text = variant === 'dangerOutline' ? colors.danger : colors.text;
  const fill = variant === 'danger' ? colors.danger : colors.accentStrong;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          // Disabled: a soft muted fill with readable muted text, no dark outline.
          backgroundColor: disabled ? colors.surfaceMuted : filled ? fill : colors.surface,
          borderColor: disabled ? colors.surfaceMuted : filled ? fill : outline,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text
        style={[styles.label, { color: disabled ? colors.textMuted : filled ? colors.bg : text }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
});
