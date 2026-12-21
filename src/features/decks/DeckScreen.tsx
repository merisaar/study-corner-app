import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { languageName } from '../../domain/languages';
import { useTheme } from '../../ui/theme';
import { ReviewSession } from '../review/ReviewSession';
import { practiceLabel, useDeckCounts } from '../review/useDeckCounts';
import { DeckMenu } from './DeckMenu';
import { MissingDeck } from './MissingDeck';
import { useDeck } from './useDecks';

export function DeckScreen() {
  const { id, practice } = useLocalSearchParams<{ id: string; practice?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const deck = useDeck(id);
  const [counts, reloadCounts] = useDeckCounts();
  // A new key restarts the review session, after Reset progress or for Practice all.
  const [session, setSession] = useState({ key: 0, practice: practice === '1' });

  if (deck === undefined) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (deck === null) return <MissingDeck />;

  const languages =
    deck.frontLang || deck.backLang
      ? `${languageName(deck.frontLang)} → ${languageName(deck.backLang)}`
      : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <Stack.Screen
        options={{
          title: deck.name,
          headerTitleAlign: 'center',
          headerTitle: () => (
            <View style={styles.headerTitle}>
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                style={[styles.name, { color: colors.text }]}
              >
                {deck.name}
              </Text>
              {languages ? (
                <Text numberOfLines={1} style={[styles.languages, { color: colors.textMuted }]}>
                  {languages}
                </Text>
              ) : null}
            </View>
          ),
          headerRight: () => (
            <DeckMenu
              deck={deck}
              onDeleted={() => router.back()}
              practiceLabel={practiceLabel(counts?.get(deck.id))}
              onOpen={reloadCounts}
              onReset={() => setSession(({ key }) => ({ key: key + 1, practice: false }))}
              onPracticeAll={() => setSession(({ key }) => ({ key: key + 1, practice: true }))}
            />
          ),
        }}
      />
      <ReviewSession key={session.key} deckId={deck.id} practice={session.practice} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerTitle: {
    alignItems: 'center',
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
  },
  languages: {
    fontSize: 14,
  },
});
