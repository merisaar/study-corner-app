import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useRepoContext } from '../../db/DatabaseProvider';
import { type Deck, getDeck, listDecks } from '../../db/decks';

/**
 * Loads data each time the screen comes into focus, so returning from another
 * screen shows the latest changes. `data` is undefined until the first load.
 */
function useFocusLoad<T>(load: () => Promise<T>): T | undefined {
  const [data, setData] = useState<T>();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load().then((result) => {
        if (active) setData(result);
      });
      return () => {
        active = false;
      };
    }, [load]),
  );

  return data;
}

export function useDeckList(): Deck[] | undefined {
  const context = useRepoContext();
  return useFocusLoad(useCallback(() => listDecks(context), [context]));
}

/** The deck, null if it does not exist, or undefined while loading. */
export function useDeck(id: string): Deck | null | undefined {
  const context = useRepoContext();
  return useFocusLoad(useCallback(() => getDeck(context, id), [context, id]));
}
