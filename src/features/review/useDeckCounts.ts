import { useCallback } from 'react';

import { useRepoContext } from '../../db/DatabaseProvider';
import { listQueueCardsByDeck } from '../../db/reviews';
import { dueCards, nextNewBatch } from '../../domain/queue';
import { useFocusLoad } from '../../ui/useFocusLoad';
import { localDayStart } from './useReviewSession';

/** Due and new counts as a session would start now, and the deck's total number of cards. */
export type DeckCounts = { due: number; new: number; cards: number };

/**
 * Due and new counts per deck id, as a review session would start now: every due
 * card, and the next batch of new cards. The second value reloads them.
 */
/**
 * The deck menu's practice label: "Practice all" while cards are waiting for review,
 * "Practice this deck" once there is nothing left to review, none for an empty deck.
 */
export function practiceLabel(counts: DeckCounts | undefined): string | undefined {
  if (counts === undefined || counts.cards === 0) return undefined;
  return counts.due + counts.new > 0 ? 'Practice all' : 'Practice this deck';
}

export function useDeckCounts(): [Map<string, DeckCounts> | undefined, () => void] {
  const context = useRepoContext();
  const load = useCallback(async () => {
    const byDeck = await listQueueCardsByDeck(context);
    const now = context.now();
    const counts = new Map<string, DeckCounts>();
    for (const [deckId, cards] of byDeck) {
      counts.set(deckId, {
        due: dueCards(cards, now).length,
        new: nextNewBatch(cards, localDayStart(now)).length,
        cards: cards.length,
      });
    }
    return counts;
  }, [context]);
  return useFocusLoad(load);
}
