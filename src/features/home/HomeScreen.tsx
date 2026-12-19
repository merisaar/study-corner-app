import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../ui/theme';

export function HomeScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        No decks yet
      </Text>
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        Decks you add will show up here.
      </Text>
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
  title: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  hint: {
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
});
