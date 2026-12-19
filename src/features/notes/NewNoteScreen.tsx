import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { createNote } from '../../db/notes';
import { languageName } from '../../domain/languages';
import { ModalHeader } from '../../ui/ModalHeader';
import { useTheme } from '../../ui/theme';
import { MissingDeck } from '../decks/MissingDeck';
import { useDeck } from '../decks/useDecks';
import { NoteForm } from './NoteForm';

/** Adds cards one after another; the form clears after each save. */
export function NewNoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const context = useRepoContext();
  const router = useRouter();
  const { colors } = useTheme();
  const deck = useDeck(id);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ModalHeader title="New card" onClose={() => router.back()} />
      {deck === null ? <MissingDeck /> : null}
      {deck ? (
        <NoteForm
          frontLanguage={deck.frontLang ? languageName(deck.frontLang) : null}
          backLanguage={deck.backLang ? languageName(deck.backLang) : null}
          submitLabel="Save card"
          onSubmit={async (input) => {
            await createNote(context, deck.id, input);
          }}
        />
      ) : null}
    </View>
  );
}
