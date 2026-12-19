import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useRepoContext } from '../../db/DatabaseProvider';
import { type Deck, getDeck, listDecks } from '../../db/decks';

/**
 * Loads data each time the screen comes into focus, so returning from another
 * screen shows the latest changes. `data` is undefined until the first load.
 */
function useFocusLoad<T>(load: () => Promise<T>): [T | undefined, () => void] {
  const [data, setData] = useState<T>();
  // Loads again without waiting for the screen to lose and regain focus.
  const reload = useCallback(() => {
    load().then(setData);
  }, [load]);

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

  return [data, reload];
}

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
