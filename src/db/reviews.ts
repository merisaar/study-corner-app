import type { QueueCard } from '../domain/queue';
import type { CardState, ReviewLogEntry } from '../domain/scheduling';
import type { CardDirection } from './notes';
import type { RepoContext } from './types';

/** A card with what the review screen shows and what the scheduler needs. */
export interface ReviewCard extends QueueCard, CardState {
  direction: CardDirection;
  front: string;
  back: string;
  example: string | null;
  note: string | null;
  /** The note's tags, sorted by name. */
  tags: string[];
}

interface CardRow {
  id: string;
  note_id: string;
  direction: CardDirection;
  front: string;
  back: string;
  example: string | null;
  note: string | null;
  state: number;
  schedule_status: string;
  due: number;
  last_review: number | null;
  stability: number;
  stability_fast: number;
  difficulty: number;
  scheduled_days: number;
  learning_step: number;
  reps: number;
  lapses: number;
  introduced_at: number | null;
  /** JSON array of tag names. */
  tags: string;
}

const STATE_COLUMNS = `state, schedule_status, due, last_review, stability, stability_fast,
  difficulty, scheduled_days, learning_step`;

function stateValues(card: CardState) {
  return [
    card.state,
    card.scheduleStatus,
    card.due,
    card.lastReview,
    card.stability,
    card.stabilityFast,
    card.difficulty,
    card.scheduledDays,
    card.learningStep,
  ];
}

/** Every card in a deck, oldest note first and forward before reverse. */
export async function listReviewCards({ db }: RepoContext, deckId: string): Promise<ReviewCard[]> {
  const rows = await db.getAllAsync<CardRow>(
    `SELECT c.id, c.note_id, c.direction, n.front, n.back, n.example, n.note, c.state,
       c.schedule_status, c.due, c.last_review, c.stability, c.stability_fast, c.difficulty,
       c.scheduled_days, c.learning_step, c.reps, c.lapses,
       (SELECT min(l.reviewed_at) FROM review_logs l WHERE l.card_id = c.id) AS introduced_at,
       (SELECT json_group_array(t.name) FROM note_tags nt JOIN tags t ON t.id = nt.tag_id
         WHERE nt.note_id = n.id) AS tags
     FROM cards c JOIN notes n ON n.id = c.note_id
     WHERE n.deck_id = ?
     ORDER BY n.created_at, n.id, c.direction`,
    [deckId],
  );
  return rows.map((row) => ({
    id: row.id,
    noteId: row.note_id,
    direction: row.direction,
    front: row.front,
    back: row.back,
    example: row.example,
    note: row.note,
    tags: (JSON.parse(row.tags) as string[]).sort((a, b) => a.localeCompare(b)),
    isNew: row.state === 0,
    introducedAt: row.introduced_at,
    state: row.state,
    scheduleStatus: row.schedule_status,
    due: row.due,
    lastReview: row.last_review,
    stability: row.stability,
    stabilityFast: row.stability_fast,
    difficulty: row.difficulty,
    scheduledDays: row.scheduled_days,
    learningStep: row.learning_step,
    reps: row.reps,
    lapses: row.lapses,
  }));
}

/** Stores a grade: the card's new state and its review log row, in one transaction. */
export async function recordReview(
  { db, newId, now }: RepoContext,
  cardId: string,
  next: CardState,
  log: ReviewLogEntry,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE cards SET state = ?, schedule_status = ?, due = ?, last_review = ?, stability = ?,
         stability_fast = ?, difficulty = ?, scheduled_days = ?, learning_step = ?, reps = ?,
         lapses = ?, updated_at = ?
       WHERE id = ?`,
      [...stateValues(next), next.reps, next.lapses, now(), cardId],
    );
    await db.runAsync(
      `INSERT INTO review_logs (id, card_id, rating, reviewed_at, ${STATE_COLUMNS})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), cardId, log.rating, log.reviewedAt, ...stateValues(log)],
    );
  });
}

/** The queue fields of every card, grouped by deck id, for Home's counts. */
export async function listQueueCardsByDeck({ db }: RepoContext): Promise<Map<string, QueueCard[]>> {
  const rows = await db.getAllAsync<{
    deck_id: string;
    id: string;
    note_id: string;
    state: number;
    due: number;
    introduced_at: number | null;
  }>(
    `SELECT n.deck_id, c.id, c.note_id, c.state, c.due,
       (SELECT min(l.reviewed_at) FROM review_logs l WHERE l.card_id = c.id) AS introduced_at
     FROM cards c JOIN notes n ON n.id = c.note_id
     ORDER BY n.created_at, n.id, c.direction`,
    [],
  );
  const byDeck = new Map<string, QueueCard[]>();
  for (const row of rows) {
    const card: QueueCard = {
      id: row.id,
      noteId: row.note_id,
      isNew: row.state === 0,
      due: row.due,
      introducedAt: row.introduced_at,
    };
    byDeck.set(row.deck_id, [...(byDeck.get(row.deck_id) ?? []), card]);
  }
  return byDeck;
}

/**
 * Makes every card in a deck new again: clears its FSRS state and deletes its
 * review history, in one transaction. Notes, cards and tags stay.
 */
export async function resetDeckProgress({ db, now }: RepoContext, deckId: string): Promise<void> {
  const time = now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `DELETE FROM review_logs
       WHERE card_id IN (SELECT c.id FROM cards c JOIN notes n ON n.id = c.note_id WHERE n.deck_id = ?)`,
      [deckId],
    );
    await db.runAsync(
      `UPDATE cards SET state = 0, schedule_status = 'new', due = ?, last_review = NULL,
         stability = 0, stability_fast = 0, difficulty = 0, scheduled_days = 0, learning_step = 0,
         reps = 0, lapses = 0, updated_at = ?
       WHERE note_id IN (SELECT id FROM notes WHERE deck_id = ?)`,
      [time, time, deckId],
    );
  });
}
