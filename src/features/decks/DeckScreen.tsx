import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { NoCards } from '../notes/DeckNotesList';
import { useDeckNotes } from '../notes/useNotes';

import { languageName } from '../../domain/languages';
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
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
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
      <DeckSummary deckId={deck.id} />
    </View>
  );
}

/** Placeholder for the flashcard view, which arrives with review in the next Phase 1 PR. */
function DeckSummary({ deckId }: { deckId: string }) {
  const { colors } = useTheme();
  const [data] = useDeckNotes(deckId, null);

  if (data === undefined) return null;
  if (data.notes.length === 0) return <NoCards deckId={deckId} />;

  return (
    <View style={styles.summary}>
      <Text style={[styles.placeholder, { color: colors.text }]}>Flashcards coming soon</Text>
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        Studying arrives in the next update. Add or edit cards from the ⋯ menu.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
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
  summary: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 8,
  },
  placeholder: {
    fontSize: 22,
    fontWeight: '600',
  },
  hint: {
    fontSize: 15,
    textAlign: 'center',
  },
});
