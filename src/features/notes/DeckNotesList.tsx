import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Note } from '../../db/notes';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';
import { NoteMenu } from './NoteMenu';
import { useDeckNotes } from './useNotes';

/** The deck's cards (notes) with a tag filter, or a prompt to add the first card. */
export function DeckNotesList({ deckId }: { deckId: string }) {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tag, setTag] = useState<string | null>(null);
  const [data, reload] = useDeckNotes(deckId, tag);

  if (data === undefined) return null;

  const addNote = () => router.push({ pathname: '/decks/[id]/notes/new', params: { id: deckId } });

  if (data.notes.length === 0 && tag === null) return <NoCards deckId={deckId} />;

  // A filter whose tag no longer exists falls back to all notes.
  const activeTag = tag !== null && data.tags.includes(tag) ? tag : null;
  if (activeTag !== tag) setTag(activeTag);

  return (
    <>
      {data.tags.length > 0 ? (
        <TagFilter tags={data.tags} selected={activeTag} onSelect={setTag} />
      ) : null}
      <FlatList
        data={data.notes}
        keyExtractor={(note) => note.id}
        renderItem={({ item }) => <NoteRow note={item} onDeleted={reload} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            No cards tagged “{activeTag}”.
          </Text>
        }
      />
      <View style={[styles.footer, { paddingBottom: 20 + insets.bottom }]}>
        <Button label="Add cards" onPress={addNote} />
      </View>
    </>
  );
}

/** Shown on a deck without cards: a prompt to add the first ones. */
export function NoCards({ deckId }: { deckId: string }) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <View style={styles.empty}>
      <Text style={[styles.title, { color: colors.text }]}>No cards yet</Text>
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        Add your first cards to start studying.
      </Text>
      <View style={styles.emptyAction}>
        <Button
          label="+  Add cards"
          onPress={() => router.push({ pathname: '/decks/[id]/notes/new', params: { id: deckId } })}
        />
        <Button
          label="Paste import"
          variant="secondary"
          onPress={() => router.push({ pathname: '/decks/[id]/import', params: { id: deckId } })}
        />
      </View>
    </View>
  );
}

function TagFilter({
  tags,
  selected,
  onSelect,
}: {
  tags: string[];
  selected: string | null;
  onSelect: (tag: string | null) => void;
}) {
  const { colors } = useTheme();
  const options: (string | null)[] = [null, ...tags];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      style={styles.chipBar}
      accessibilityRole="radiogroup"
      accessibilityLabel="Tag filter"
    >
      {options.map((option) => {
        const active = option === selected;
        const label = option ?? 'All';
        return (
          <Pressable
            key={label}
            accessibilityRole="radio"
            accessibilityLabel={`Tag filter: ${label}`}
            accessibilityState={{ checked: active }}
            onPress={() => onSelect(option)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.accentStrong : colors.surfaceMuted,
                borderColor: active ? colors.accentStrong : colors.border,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: active ? colors.bg : colors.text }]}>
              {option === null ? label : `#${label}`}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function NoteRow({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens the card for editing"
        onPress={() => router.push({ pathname: '/notes/[noteId]', params: { noteId: note.id } })}
        style={({ pressed }) => [styles.rowMain, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Text style={[styles.front, { color: colors.text }]}>{note.front}</Text>
        <Text style={[styles.back, { color: colors.textMuted }]}>{note.back}</Text>
        {note.tags.length > 0 ? (
          <Text style={[styles.tags, { color: colors.textMuted }]}>
            {note.tags.map((name) => `#${name}`).join(' ')}
          </Text>
        ) : null}
      </Pressable>
      <NoteMenu note={note} onDeleted={onDeleted} />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
  },
  hint: {
    fontSize: 15,
    textAlign: 'center',
  },
  emptyAction: {
    alignSelf: 'stretch',
    marginTop: 16,
    marginBottom: 4,
    gap: 12,
  },
  chipBar: {
    flexGrow: 0,
  },
  chips: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 8,
  },
  chip: {
    minHeight: 40,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 15,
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
    gap: 2,
  },
  front: {
    fontSize: 17,
    fontWeight: '600',
  },
  back: {
    fontSize: 15,
  },
  tags: {
    fontSize: 14,
    marginTop: 4,
  },
  footer: {
    padding: 20,
  },
});
