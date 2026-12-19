import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { updateDeck } from '../../db/decks';
import { useTheme } from '../../ui/theme';
import { DeckForm } from './DeckForm';
import { MissingDeck } from './MissingDeck';
import { useDeck } from './useDecks';

export function DeckSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const context = useRepoContext();
  const router = useRouter();
  const { colors } = useTheme();
  const deck = useDeck(id);

  if (deck === undefined) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (deck === null) return <MissingDeck />;

  return (
    <DeckForm
      initial={deck}
      title="Deck settings"
      submitLabel="Save changes"
      onSubmit={async (input) => {
        await updateDeck(context, id, input);
        return () => router.back();
      }}
    />
  );
}
