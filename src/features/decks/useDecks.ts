import { useCallback } from 'react';

import { useRepoContext } from '../../db/DatabaseProvider';
import { type Deck, getDeck, listDecks } from '../../db/decks';
import { useFocusLoad } from '../../ui/useFocusLoad';

/** The decks, undefined while loading, and a function that loads them again. */
export function useDeckList(): [Deck[] | undefined, () => void] {
  const context = useRepoContext();
  return useFocusLoad(useCallback(() => listDecks(context), [context]));
}

/** The deck, null if it does not exist, or undefined while loading. */
export function useDeck(id: string): Deck | null | undefined {
  const context = useRepoContext();
  return useFocusLoad(useCallback(() => getDeck(context, id), [context, id]))[0];
}
