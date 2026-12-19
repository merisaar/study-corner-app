import { Stack, useRouter } from 'expo-router';
import { AccessibilityInfo } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { createDeck } from '../../db/decks';
import { CloseButton } from '../../ui/CloseButton';
import { DeckForm } from './DeckForm';

export function NewDeckScreen() {
  const context = useRepoContext();
  const router = useRouter();

  return (
    <>
      <Stack.Screen options={{ headerLeft: () => <CloseButton onPress={() => router.back()} /> }} />
      <DeckForm
        submitLabel="Add deck"
        onSubmit={async (input) => {
          const deck = await createDeck(context, input);
          AccessibilityInfo.announceForAccessibility('Deck created');
          return () => router.replace({ pathname: '/decks/[id]', params: { id: deck.id } });
        }}
      />
    </>
  );
}
