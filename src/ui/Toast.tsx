import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text } from 'react-native';

import { useTheme } from './theme';

const SHOW_FOR = 1800;

/**
 * A short confirmation that fades in, stays briefly and fades out. A new `id`
 * shows `message` again; screen readers hear it as an announcement.
 */
export function Toast({ message, id }: { message: string; id: number }) {
  const { colors } = useTheme();
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (id === 0) return;
    AccessibilityInfo.announceForAccessibility(message);
    opacity.setValue(0);
    const animation = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.delay(SHOW_FOR),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [id, message, opacity]);

  if (id === 0) return null;

  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.toast, { backgroundColor: colors.accentStrong, opacity }]}
    >
      <Text style={[styles.text, { color: colors.bg }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
  },
});
