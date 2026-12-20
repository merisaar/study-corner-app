import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { updateNote } from '../../db/notes';
import { ModalHeader } from '../../ui/ModalHeader';
import { useTheme } from '../../ui/theme';
import { useDeckList } from '../decks/useDecks';
import { NoteForm } from './NoteForm';
import { useNote } from './useNotes';

export function EditNoteScreen() {
  const { noteId } = useLocalSearchParams<{ noteId: string }>();
  const context = useRepoContext();
  const router = useRouter();
  const { colors } = useTheme();
  const note = useNote(noteId);
  const [decks] = useDeckList();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ModalHeader title="Edit card" onClose={() => router.back()} />
      {note === null ? (
        <View style={styles.missing}>
          <Text style={[styles.missingText, { color: colors.text }]}>
            This card no longer exists.
          </Text>
        </View>
      ) : null}
      {note && decks ? (
        <NoteForm
          initial={{
            front: note.front,
            back: note.back,
            example: note.example ?? '',
            note: note.note ?? '',
            tags: note.tags.join(' '),
          }}
          decks={decks}
          initialDeckId={note.deckId}
          submitLabel="Save changes"
          onSubmit={async (input, deckId) => {
            await updateNote(context, note.id, input, deckId);
            return () => router.back();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  missingText: {
    fontSize: 16,
    textAlign: 'center',
  },
});
