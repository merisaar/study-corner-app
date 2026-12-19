import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { deleteDeck } from '../../db/decks';
import { languageName } from '../../domain/languages';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';
import { MissingDeck } from './MissingDeck';
import { useDeck } from './useDecks';

export function DeckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const context = useRepoContext();
  const router = useRouter();
  const { colors } = useTheme();
  const deck = useDeck(id);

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

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: deck.name }} />
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Detail label="Front language" value={languageName(deck.frontLang)} />
        <Detail label="Back language" value={languageName(deck.backLang)} />
        <Detail label="New cards per day" value={String(deck.newPerDay)} />
      </View>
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
    </ScrollView>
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

const styles = StyleSheet.create({
  content: {
    padding: 20,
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
});
