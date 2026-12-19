import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { deleteNote, type Note } from '../../db/notes';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';

type Sheet = 'menu' | 'confirm' | null;

/** The ⋯ button for a card (a note), with Edit and Delete behind it. */
export function NoteMenu({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const { colors } = useTheme();
  const router = useRouter();
  const context = useRepoContext();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    try {
      await deleteNote(context, note.id);
      setSheet(null);
      AccessibilityInfo.announceForAccessibility('Card deleted');
      onDeleted();
    } catch {
      setError('Could not delete the card. Please try again.');
    }
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More actions for ${note.front}`}
        hitSlop={4}
        onPress={() => setSheet('menu')}
        style={({ pressed }) => [styles.more, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Text style={[styles.dots, { color: colors.text }]}>⋯</Text>
      </Pressable>
      <BottomSheet visible={sheet === 'menu'} title={note.front} onClose={() => setSheet(null)}>
        <Button
          label="Edit card"
          variant="secondary"
          onPress={() => {
            setSheet(null);
            router.push({ pathname: '/notes/[noteId]', params: { noteId: note.id } });
          }}
        />
        <Button
          label="Delete card"
          variant="secondary"
          onPress={() => {
            setError(null);
            setSheet('confirm');
          }}
        />
      </BottomSheet>
      <BottomSheet
        visible={sheet === 'confirm'}
        title="Delete card?"
        message={`“${note.front}” and its review history will be deleted. This cannot be undone.`}
        onClose={() => setSheet(null)}
      >
        {error ? (
          <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
            {error}
          </Text>
        ) : null}
        <Button label="Delete card" variant="danger" onPress={remove} />
        <Button label="Cancel" variant="secondary" onPress={() => setSheet(null)} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  more: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    fontSize: 24,
    fontWeight: '600',
  },
  error: {
    fontSize: 15,
  },
});
