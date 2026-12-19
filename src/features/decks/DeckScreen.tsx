import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { languageName } from '../../domain/languages';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';
import { DeckMenu } from './DeckMenu';
import { MissingDeck } from './MissingDeck';
import { useDeck } from './useDecks';

export function DeckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const deck = useDeck(id);

  if (deck === undefined) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (deck === null) return <MissingDeck />;

  const languages =
    deck.frontLang || deck.backLang
      ? `${languageName(deck.frontLang)} → ${languageName(deck.backLang)}`
      : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Stack.Screen
        options={{
          title: deck.name,
          headerTitleAlign: 'center',
          headerTitle: () => (
            <View style={styles.headerTitle}>
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                style={[styles.name, { color: colors.text }]}
              >
                {deck.name}
              </Text>
              {languages ? (
                <Text numberOfLines={1} style={[styles.languages, { color: colors.textMuted }]}>
                  {languages}
                </Text>
              ) : null}
            </View>
          ),
          headerRight: () => <DeckMenu deck={deck} onDeleted={() => router.back()} />,
        }}
      />
      <Text style={[styles.title, { color: colors.text }]}>No notes yet</Text>
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        Add your first note to start building cards.
      </Text>
      <View style={styles.action}>
        {/* Notes and paste import arrive in the next Phase 1 PRs. */}
        <Button
          label="+  Add first note"
          onPress={() => {}}
          disabled
          accessibilityHint="Coming in the next update"
        />
      </View>
      <Text style={[styles.hint, { color: colors.textMuted }]}>or Paste import</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 8,
  },
  headerTitle: {
    alignItems: 'center',
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
  },
  languages: {
    fontSize: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
  },
  hint: {
    fontSize: 15,
    textAlign: 'center',
  },
  action: {
    alignSelf: 'stretch',
    marginTop: 16,
    marginBottom: 4,
  },
});
