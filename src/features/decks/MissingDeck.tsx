import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../ui/theme';

/** Shown when a deck link points at a deck that no longer exists. */
export function MissingDeck() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.text }]}>This deck no longer exists.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  text: {
    fontSize: 16,
    textAlign: 'center',
  },
});
