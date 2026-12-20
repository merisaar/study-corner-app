/**
 * Review queue rules (SPEC.md §4.3). Pure: callers pass in the cards and the
 * start of the current local calendar day.
 */

/** A card as the queue needs it. */
export type QueueCard = {
  id: string;
  noteId: string;
  /** True until the card has been reviewed for the first time. */
  isNew: boolean;
  due: number;
  /** When the card was first reviewed; null while it is new. */
  introducedAt: number | null;
};

/** New cards per batch (SPEC.md: a soft limit fixed at 10 for now). */
export const NEW_BATCH_SIZE = 10;

/** Review cards that are due, oldest due first. There is no cap. */
export function dueCards<T extends QueueCard>(cards: readonly T[], now: number): T[] {
  return cards.filter((card) => !card.isNew && card.due <= now).sort((a, b) => a.due - b.due);
}

/**
 * The next batch of new cards, in the order given (oldest note first). A note's
 * two cards are never introduced on the same local day: a card is skipped when
 * its sibling was first reviewed today, or is already in this batch or in
 * `alreadyQueued` (earlier batches of this session).
 */
export function nextNewBatch<T extends QueueCard>(
  cards: readonly T[],
  dayStart: number,
  alreadyQueued: ReadonlySet<string> = new Set(),
  limit: number = NEW_BATCH_SIZE,
): T[] {
  const busyNotes = new Set<string>();
  for (const card of cards) {
    if (card.introducedAt !== null && card.introducedAt >= dayStart) busyNotes.add(card.noteId);
    if (alreadyQueued.has(card.id)) busyNotes.add(card.noteId);
  }

  const batch: T[] = [];
  for (const card of cards) {
    if (batch.length >= limit) break;
    if (!card.isNew || alreadyQueued.has(card.id) || busyNotes.has(card.noteId)) continue;
    batch.push(card);
    busyNotes.add(card.noteId);
  }
  return batch;
}
