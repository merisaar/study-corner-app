import { useCallback } from 'react';

import { useRepoContext } from '../../db/DatabaseProvider';
import { listQueueCardsByDeck } from '../../db/reviews';
import { dueCards, nextNewBatch } from '../../domain/queue';
import { useFocusLoad } from '../../ui/useFocusLoad';
import { localDayStart } from './useReviewSession';

export type DeckCounts = { due: number; new: number };

/**
 * Due and new counts per deck id, as a review session would start now: every due
 * card, and the next batch of new cards.
 */
export function useDeckCounts(): Map<string, DeckCounts> | undefined {
  const context = useRepoContext();
  const load = useCallback(async () => {
    const byDeck = await listQueueCardsByDeck(context);
    const now = context.now();
    const counts = new Map<string, DeckCounts>();
    for (const [deckId, cards] of byDeck) {
      counts.set(deckId, {
        due: dueCards(cards, now).length,
        new: nextNewBatch(cards, localDayStart(now)).length,
      });
    }
    return counts;
  }, [context]);
  return useFocusLoad(load)[0];
}
