import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { createNote } from '../../db/notes';
import { ModalHeader } from '../../ui/ModalHeader';
import { useTheme } from '../../ui/theme';
import { MissingDeck } from '../decks/MissingDeck';
import { useDeck, useDeckList } from '../decks/useDecks';
import { NoteForm } from './NoteForm';

/** Adds cards one after another; the form clears after each save. */
export function NewNoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const context = useRepoContext();
  const router = useRouter();
  const { colors } = useTheme();
  const deck = useDeck(id);
  const [decks] = useDeckList();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ModalHeader title="New card" onClose={() => router.back()} />
      {deck === null ? <MissingDeck /> : null}
      {deck && decks ? (
        <NoteForm
          decks={decks}
          initialDeckId={deck.id}
          submitLabel="Save card"
          onSubmit={async (input, deckId) => {
            await createNote(context, deckId, input);
          }}
        />
      ) : null}
    </View>
  );
}
