import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { deleteDeck } from '../../db/decks';
import type { Note } from '../../db/notes';
import { languageName } from '../../domain/languages';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';
import { useDeckNotes } from '../notes/useNotes';
import { MissingDeck } from './MissingDeck';
import { useDeck } from './useDecks';

export function DeckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const context = useRepoContext();
  const router = useRouter();
  const { colors } = useTheme();
  const deck = useDeck(id);
  const [tag, setTag] = useState<string | null>(null);
  const data = useDeckNotes(id, tag);

  if (deck === undefined) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (deck === null) return <MissingDeck />;

  function confirmDelete() {
    Alert.alert(
      'Delete deck?',
      `“${deck!.name}” and everything in it will be deleted. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDeck(context, id);
              router.back();
            } catch {
              Alert.alert('Could not delete the deck. Please try again.');
            }
          },
        },
      ],
    );
  }

  const header = (
    <View style={styles.section}>
      <Stack.Screen options={{ title: deck.name }} />
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Detail label="Front language" value={languageName(deck.frontLang)} />
        <Detail label="Back language" value={languageName(deck.backLang)} />
        <Detail label="New cards per day" value={String(deck.newPerDay)} />
      </View>
      <Button
        label="Add note"
        onPress={() => router.push({ pathname: '/decks/[id]/notes/new', params: { id } })}
      />
      {data && data.tags.length > 0 ? (
        <TagFilter tags={data.tags} selected={tag} onSelect={setTag} />
      ) : null}
      {data && data.notes.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textMuted }]}>
          {tag === null ? 'No notes yet.' : `No notes tagged “${tag}”.`}
        </Text>
      ) : null}
    </View>
  );

  const footer = (
    <View style={styles.section}>
      <Button
        label="Deck settings"
        variant="secondary"
        onPress={() => router.push({ pathname: '/decks/[id]/settings', params: { id } })}
      />
      <Button
        label="Delete deck"
        variant="secondary"
        accessibilityHint="Asks for confirmation first"
        onPress={confirmDelete}
      />
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      data={data?.notes ?? []}
      keyExtractor={(note) => note.id}
      renderItem={({ item }) => (
        <NoteRow
          note={item}
          onPress={() => router.push({ pathname: '/notes/[noteId]', params: { noteId: item.id } })}
        />
      )}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
    />
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();

  return (
    <View style={styles.detail}>
      <Text style={[styles.detailLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.text }]}>{value}</Text>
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
  const options: { label: string; value: string | null }[] = [
    { label: 'All', value: null },
    ...tags.map((name) => ({ label: name, value: name })),
  ];

  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Filter by tag">
      {options.map((option) => {
        const active = option.value === selected;
        return (
          <Pressable
            key={option.value ?? 'all'}
            accessibilityRole="radio"
            accessibilityLabel={`Tag filter: ${option.label}`}
            accessibilityState={{ checked: active }}
            onPress={() => onSelect(option.value)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.accentStrong : colors.surfaceMuted,
                borderColor: active ? colors.accentStrong : colors.border,
              },
            ]}
          >
            <Text style={{ color: active ? colors.bg : colors.text, fontSize: 15 }}>
              {active ? '✓ ' : ''}
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function NoteRow({ note, onPress }: { note: Note; onPress: () => void }) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[styles.front, { color: colors.text }]}>{note.front}</Text>
      <Text style={[styles.back, { color: colors.textMuted }]}>{note.back}</Text>
      {note.tags.length > 0 ? (
        <Text style={[styles.back, { color: colors.textMuted }]}>
          {note.tags.map((name) => `#${name}`).join(' ')}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 12,
  },
  section: {
    gap: 16,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  detail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailLabel: {
    fontSize: 15,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 48,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  empty: {
    fontSize: 15,
    textAlign: 'center',
  },
  row: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 4,
  },
  front: {
    fontSize: 17,
    fontWeight: '600',
  },
  back: {
    fontSize: 15,
  },
});
