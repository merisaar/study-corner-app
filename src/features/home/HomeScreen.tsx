import { Link, useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Deck } from '../../db/decks';
import { languageName } from '../../domain/languages';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';
import { useDeckList } from '../decks/useDecks';

export function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const decks = useDeckList();
  const insets = useSafeAreaInsets();

  if (decks === undefined) {
    return <View style={[styles.container, { backgroundColor: colors.bg }]} />;
  }

  const addDeck = <Button label="Add deck" onPress={() => router.push('/decks/new')} />;

  if (decks.length === 0) {
    return (
      <View style={[styles.container, styles.empty, { backgroundColor: colors.bg }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          No decks yet
        </Text>
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          Decks you add will show up here.
        </Text>
        <View style={styles.emptyAction}>{addDeck}</View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={decks}
        keyExtractor={(deck) => deck.id}
        renderItem={({ item }) => <DeckRow deck={item} />}
        contentContainerStyle={styles.list}
      />
      <View style={[styles.footer, { paddingBottom: 20 + insets.bottom }]}>{addDeck}</View>
    </View>
  );
}

function DeckRow({ deck }: { deck: Deck }) {
  const { colors } = useTheme();
  const languages =
    deck.frontLang || deck.backLang
      ? `${languageName(deck.frontLang)} → ${languageName(deck.backLang)}`
      : null;

  return (
    <Link href={{ pathname: '/decks/[id]', params: { id: deck.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text style={[styles.deckName, { color: colors.text }]}>{deck.name}</Text>
        {languages ? (
          <Text style={[styles.hint, { color: colors.textMuted }]}>{languages}</Text>
        ) : null}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  emptyAction: {
    marginTop: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  hint: {
    fontSize: 15,
    marginTop: 4,
  },
  list: {
    padding: 20,
    gap: 12,
  },
  row: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  deckName: {
    fontSize: 17,
    fontWeight: '600',
  },
  footer: {
    padding: 20,
  },
});
