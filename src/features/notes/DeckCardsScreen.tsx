import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { useTheme } from '../../ui/theme';
import { MissingDeck } from '../decks/MissingDeck';
import { useDeck } from '../decks/useDecks';
import { DeckNotesList } from './DeckNotesList';

/** Every card in a deck, to filter by tag, edit or delete. */
export function DeckCardsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const deck = useDeck(id);

  if (deck === undefined) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (deck === null) return <MissingDeck />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: `${deck.name} · Cards` }} />
      <DeckNotesList deckId={deck.id} />
    </View>
  );
}
