import { useRouter } from 'expo-router';

import { useRepoContext } from '../../db/DatabaseProvider';
import { createDeck } from '../../db/decks';
import { DeckForm } from './DeckForm';

export function NewDeckScreen() {
  const context = useRepoContext();
  const router = useRouter();

  return (
    <DeckForm
      submitLabel="Add deck"
      onSubmit={async (input) => {
        const deck = await createDeck(context, input);
        router.replace({ pathname: '/decks/[id]', params: { id: deck.id } });
      }}
    />
  );
}
