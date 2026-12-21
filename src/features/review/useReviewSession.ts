import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useRepoContext } from '../../db/DatabaseProvider';
import { listReviewCards, recordReview, type ReviewCard } from '../../db/reviews';
import { dueCards, nextNewBatch } from '../../domain/queue';
import { getScheduler, type GradeOutcome, previewGrades } from '../../domain/scheduling';

/** Cards due again within this time come back later in the same session. */
const REQUEUE_WITHIN = 60 * 60 * 1000;

/** The start of the local calendar day containing `time`. */
export function localDayStart(time: number): number {
  const day = new Date(time);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

export type Session =
  | { status: 'loading' }
  /** The deck has no cards at all. */
  | { status: 'empty' }
  /** Nothing is due and there are no new cards left to introduce. */
  | { status: 'caught-up' }
  | {
      status: 'studying';
      card: ReviewCard;
      revealed: boolean;
      /** Rating choices; filled in once the answer is shown. */
      outcomes: GradeOutcome[];
      position: number;
      total: number;
      /** Practising every card in the deck: nothing is rated or saved. */
      practice: boolean;
    }
  | {
      status: 'done';
      reviewed: number;
      practice: boolean;
      canStudyMore: boolean;
    };

/** Shuffles a copy of `items` (Fisher–Yates). */
function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Runs one deck's review session: due cards first, then a batch of new cards.
 * With `practice`, it starts with Practice all instead.
 */
export function useReviewSession(deckId: string, { practice = false } = {}) {
  const context = useRepoContext();
  const [session, setSession] = useState<Session>({ status: 'loading' });
  // Mutable session progress; the rendered state above is derived from it.
  const queue = useRef<ReviewCard[]>([]);
  const queued = useRef(new Set<string>());
  const reviewed = useRef(0);
  // Whether a card has been rated in this session, and whether we are practising.
  const graded = useRef(false);
  const practising = useRef(false);

  const show = useCallback((revealed: boolean, outcomes: GradeOutcome[] = []) => {
    const [card] = queue.current;
    if (card === undefined) return false;
    setSession({
      status: 'studying',
      card,
      revealed,
      outcomes,
      position: reviewed.current + 1,
      total: reviewed.current + queue.current.length,
      practice: practising.current,
    });
    return true;
  }, []);

  /** Queues the next batch of new cards; false when there are none left. */
  const addNewBatch = useCallback(
    async (cards: ReviewCard[]) => {
      const batch = nextNewBatch(cards, localDayStart(context.now()), queued.current);
      for (const card of batch) queued.current.add(card.id);
      queue.current.push(...batch);
      return batch.length > 0;
    },
    [context],
  );

  const finish = useCallback(async () => {
    const cards = await listReviewCards(context, deckId);
    const more = nextNewBatch(cards, localDayStart(context.now()), queued.current);
    setSession({
      status: 'done',
      reviewed: reviewed.current,
      practice: practising.current,
      canStudyMore: more.length > 0,
    });
  }, [context, deckId]);

  /** Goes through every card in the deck in random order, without rating or saving anything. */
  const practiceAll = useCallback(async () => {
    const cards = await listReviewCards(context, deckId);
    practising.current = true;
    reviewed.current = 0;
    queue.current = shuffled(cards);
    if (!show(false)) setSession({ status: 'empty' });
  }, [context, deckId, show]);

  const start = useCallback(async () => {
    queue.current = [];
    queued.current = new Set();
    reviewed.current = 0;
    graded.current = false;
    practising.current = false;
    if (practice) {
      await practiceAll();
      return;
    }
    const cards = await listReviewCards(context, deckId);
    if (cards.length === 0) {
      setSession({ status: 'empty' });
      return;
    }
    const due = dueCards(cards, context.now());
    for (const card of due) queued.current.add(card.id);
    queue.current.push(...due);
    await addNewBatch(cards);
    if (!show(false)) setSession({ status: 'caught-up' });
  }, [addNewBatch, context, deckId, practice, practiceAll, show]);

  // Start (or restart) whenever the deck comes into view, unless a session is under way.
  useFocusEffect(
    useCallback(() => {
      if (!graded.current && !practising.current) start();
    }, [start]),
  );

  const reveal = useCallback(async () => {
    const [card] = queue.current;
    if (card === undefined) return;
    const outcomes = previewGrades(await getScheduler(), card.id, card, context.now());
    show(true, outcomes);
  }, [context, show]);

  const grade = useCallback(
    async (outcome: GradeOutcome) => {
      const card = queue.current.shift();
      if (card === undefined) return;
      reviewed.current += 1;
      graded.current = true;
      await recordReview(context, card.id, outcome.next, outcome.log);
      // A card that is due again soon (such as after Again) comes back this session.
      if (outcome.next.due - outcome.log.reviewedAt < REQUEUE_WITHIN) {
        queue.current.push({ ...card, ...outcome.next, isNew: false });
      }
      if (!show(false)) await finish();
    },
    [context, finish, show],
  );

  const studyMore = useCallback(async () => {
    // Coming from practice, count afresh; otherwise the session simply continues.
    if (practising.current) reviewed.current = 0;
    practising.current = false;
    const cards = await listReviewCards(context, deckId);
    await addNewBatch(cards);
    if (!show(false)) await finish();
  }, [addNewBatch, context, deckId, finish, show]);

  /** In practice: moves on to the next card. Nothing is saved. */
  const next = useCallback(async () => {
    if (queue.current.shift() === undefined) return;
    reviewed.current += 1;
    if (!show(false)) await finish();
  }, [finish, show]);

  return { session, reveal, grade, next, studyMore, practiceAll };
}
