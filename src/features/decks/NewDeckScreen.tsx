import { Stack, useRouter } from 'expo-router';
import { AccessibilityInfo } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { createDeck } from '../../db/decks';
import { ModalHeader } from '../../ui/ModalHeader';
import { DeckForm } from './DeckForm';

export function NewDeckScreen() {
  const context = useRepoContext();
  const router = useRouter();

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ModalHeader title="New deck" onClose={() => router.back()} />
      <DeckForm
        submitLabel="Create deck"
        onSubmit={async (input) => {
          const deck = await createDeck(context, input);
          AccessibilityInfo.announceForAccessibility('Deck created');
          return () => router.replace({ pathname: '/decks/[id]', params: { id: deck.id } });
        }}
      />
    </>
  );
}
