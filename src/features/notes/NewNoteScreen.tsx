import { useLocalSearchParams, useRouter } from 'expo-router';

import { useRepoContext } from '../../db/DatabaseProvider';
import { createNote } from '../../db/notes';
import { NoteForm } from './NoteForm';

export function NewNoteScreen() {
  const { id: deckId } = useLocalSearchParams<{ id: string }>();
  const context = useRepoContext();
  const router = useRouter();

  return (
    <NoteForm
      submitLabel="Add note"
      onSubmit={async (input) => {
        await createNote(context, deckId, input);
        router.back();
      }}
    />
  );
}
