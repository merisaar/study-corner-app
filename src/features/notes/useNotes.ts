import { useCallback } from 'react';

import { useRepoContext } from '../../db/DatabaseProvider';
import { getNote, listNotes, type Note } from '../../db/notes';
import { listDeckTags } from '../../db/tags';
import { useFocusLoad } from '../../ui/useFocusLoad';

export type DeckNotes = { notes: Note[]; tags: string[] };

/** The deck's notes (only those with `tag` when given), every tag used in the deck, and a reload. */
export function useDeckNotes(
  deckId: string,
  tag: string | null,
): [DeckNotes | undefined, () => void] {
  const context = useRepoContext();
  return useFocusLoad(
    useCallback(async () => {
      const [notes, tags] = await Promise.all([
        listNotes(context, deckId, tag === null ? {} : { tag }),
        listDeckTags(context, deckId),
      ]);
      return { notes, tags };
    }, [context, deckId, tag]),
  );
}

/** The note, null if it does not exist, or undefined while loading. */
export function useNote(id: string): Note | null | undefined {
  const context = useRepoContext();
  return useFocusLoad(useCallback(() => getNote(context, id), [context, id]))[0];
}
