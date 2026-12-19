import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { deleteNote, updateNote } from '../../db/notes';
import { useTheme } from '../../ui/theme';
import { NoteForm } from './NoteForm';
import { useNote } from './useNotes';

export function EditNoteScreen() {
  const { noteId } = useLocalSearchParams<{ noteId: string }>();
  const context = useRepoContext();
  const router = useRouter();
  const { colors } = useTheme();
  const note = useNote(noteId);

  if (note === undefined) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (note === null) {
    return (
      <View style={[styles.missing, { backgroundColor: colors.bg }]}>
        <Text style={[styles.missingText, { color: colors.text }]}>
          This note no longer exists.
        </Text>
      </View>
    );
  }

  function confirmDelete() {
    Alert.alert(
      'Delete note?',
      'The note and both of its cards will be deleted. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteNote(context, noteId);
              router.back();
            } catch {
              Alert.alert('Could not delete the note. Please try again.');
            }
          },
        },
      ],
    );
  }

  return (
    <NoteForm
      initial={note}
      submitLabel="Save"
      onSubmit={async (input) => {
        await updateNote(context, noteId, input);
        router.back();
      }}
      onDelete={confirmDelete}
    />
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
