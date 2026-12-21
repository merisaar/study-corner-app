import { useRouter } from 'expo-router';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Deck } from '../../db/decks';
import { languageName } from '../../domain/languages';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';
import { DeckMenu } from '../decks/DeckMenu';
import { useDeckList } from '../decks/useDecks';
import { type DeckCounts, practiceLabel, useDeckCounts } from '../review/useDeckCounts';

export function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [decks, reload] = useDeckList();
  const [counts, reloadCounts] = useDeckCounts();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  // About 70% of the screen width as in the mockup, and never taller than a third of it.
  const mascotWidth = Math.min(window.width * 0.7, (window.height / 3) * (800 / 617), 360);

  if (decks === undefined) {
    return <View style={[styles.container, { backgroundColor: colors.bg }]} />;
  }

  if (decks.length === 0) {
    return (
      <View style={[styles.container, styles.empty, { backgroundColor: colors.bg }]}>
        <Image
          source={require('../../../assets/mascot.png')}
          style={[styles.mascot, { width: mascotWidth, height: (mascotWidth * 617) / 800 }]}
          resizeMode="contain"
          accessible={false}
          importantForAccessibility="no"
        />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          No decks yet
        </Text>
        <Text style={[styles.hint, styles.centered, { color: colors.textMuted }]}>
          Create your first deck to start storing your words and phrases.
        </Text>
        <View style={styles.emptyAction}>
          <Button label="Create your first deck" onPress={() => router.push('/decks/new')} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={decks}
        keyExtractor={(deck) => deck.id}
        renderItem={({ item }) => (
          <DeckRow
            deck={item}
            counts={counts?.get(item.id)}
            onDeleted={reload}
            onReset={reloadCounts}
          />
        )}
        contentContainerStyle={styles.list}
      />
      <View style={[styles.footer, { paddingBottom: 20 + insets.bottom }]}>
        <Button label="Add deck" onPress={() => router.push('/decks/new')} />
      </View>
    </View>
  );
}

function DeckRow({
  deck,
  counts,
  onDeleted,
  onReset,
}: {
  deck: Deck;
  counts: DeckCounts | undefined;
  onDeleted: () => void;
  onReset: () => void;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const languages =
    deck.frontLang || deck.backLang
      ? `${languageName(deck.frontLang)} → ${languageName(deck.backLang)}`
      : null;

  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <DeckMenu
        deck={deck}
        onDeleted={onDeleted}
        onReset={onReset}
        practiceLabel={practiceLabel(counts)}
      >
        {(openMenu) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/decks/[id]', params: { id: deck.id } })}
            onLongPress={openMenu}
            style={({ pressed }) => [styles.rowMain, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.deckName, { color: colors.text }]}>{deck.name}</Text>
            {languages ? (
              <Text style={[styles.hint, { color: colors.textMuted }]}>{languages}</Text>
            ) : null}
            {counts ? (
              <Text style={[styles.counts, { color: colors.text }]}>
                {counts.due} due · {counts.new} new
              </Text>
            ) : null}
          </Pressable>
        )}
      </DeckMenu>
    </View>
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
  mascot: {
    marginBottom: 16,
  },
  emptyAction: {
    marginTop: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  counts: {
    fontSize: 14,
    marginTop: 4,
  },
  hint: {
    fontSize: 15,
    marginTop: 4,
  },
  centered: {
    textAlign: 'center',
  },
  list: {
    padding: 20,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingRight: 4,
  },
  rowMain: {
    flex: 1,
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
