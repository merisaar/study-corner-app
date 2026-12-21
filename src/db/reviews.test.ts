import { createDeck } from './decks';
import { initDatabase } from './migrations';
import { createNote, deleteNote } from './notes';
import type { CardState, ReviewLogEntry } from '../domain/scheduling';
import { listQueueCardsByDeck, listReviewCards, recordReview, resetDeckProgress } from './reviews';
import { createTestContext, createTestDb, type TestDb } from './testing/testDb';
import type { RepoContext } from './types';

let db: TestDb;
let ctx: RepoContext;
let setTime: (value: number) => void;
let deckId: string;

beforeEach(async () => {
  db = createTestDb();
  await initDatabase(db);
  ({ context: ctx, setTime } = createTestContext(db, 1000));
  deckId = (await createDeck(ctx, { name: 'Norsk' })).id;
});

afterEach(() => {
  db.close();
});

const reviewed: CardState = {
  state: 2,
  scheduleStatus: 'review',
  due: 90_000,
  lastReview: 5000,
  stability: 2.3,
  stabilityFast: 1.8,
  difficulty: 5.1,
  scheduledDays: 1.2,
  learningStep: 0,
  reps: 1,
  lapses: 0,
};

const log: ReviewLogEntry = {
  rating: 3,
  reviewedAt: 5000,
  state: 0,
  scheduleStatus: 'new',
  due: 1000,
  lastReview: null,
  stability: 0,
  stabilityFast: 0,
  difficulty: 0,
  scheduledDays: 0,
  learningStep: 0,
  reps: 0,
  lapses: 0,
};

describe('listReviewCards', () => {
  it('lists new cards with their note text, oldest note first, forward first', async () => {
    await createNote(ctx, deckId, {
      front: 'hus',
      back: 'house',
      example: 'Et hus.',
      tags: 'substantiv A1',
    });
    setTime(2000);
    await createNote(ctx, deckId, { front: 'bil', back: 'car' });

    const cards = await listReviewCards(ctx, deckId);

    expect(cards[2].tags).toEqual([]);
    expect(cards.map((c) => [c.front, c.direction])).toEqual([
      ['hus', 'forward'],
      ['hus', 'reverse'],
      ['bil', 'forward'],
      ['bil', 'reverse'],
    ]);
    expect(cards[0]).toMatchObject({
      back: 'house',
      example: 'Et hus.',
      note: null,
      tags: ['A1', 'substantiv'],
      isNew: true,
      state: 0,
      scheduleStatus: 'new',
      reps: 0,
      lastReview: null,
      introducedAt: null,
    });
  });

  it('only lists cards of the given deck', async () => {
    const other = (await createDeck(ctx, { name: 'Spansk' })).id;
    await createNote(ctx, other, { front: 'casa', back: 'house' });

    expect(await listReviewCards(ctx, deckId)).toEqual([]);
  });
});

describe('recordReview', () => {
  it('stores the new card state and a log row, and marks when the card was introduced', async () => {
    const note = await createNote(ctx, deckId, { front: 'hus', back: 'house' });
    const [card] = await listReviewCards(ctx, deckId);
    setTime(5000);

    await recordReview(ctx, card.id, reviewed, log);

    const [after] = await listReviewCards(ctx, deckId);
    expect(after).toMatchObject({ ...reviewed, isNew: false, introducedAt: 5000 });
    const logs = await db.getAllAsync('SELECT card_id, rating, reviewed_at FROM review_logs', []);
    expect(logs).toEqual([{ card_id: card.id, rating: 3, reviewed_at: 5000 }]);

    await deleteNote(ctx, note.id);
    expect(await db.getAllAsync('SELECT id FROM review_logs', [])).toEqual([]);
  });

  it('keeps the first review time as the introduction time', async () => {
    await createNote(ctx, deckId, { front: 'hus', back: 'house' });
    const [card] = await listReviewCards(ctx, deckId);

    await recordReview(ctx, card.id, reviewed, log);
    await recordReview(ctx, card.id, reviewed, { ...log, reviewedAt: 9000 });

    expect((await listReviewCards(ctx, deckId))[0].introducedAt).toBe(5000);
  });

  it('writes nothing when the log cannot be stored', async () => {
    await createNote(ctx, deckId, { front: 'hus', back: 'house' });
    const [card] = await listReviewCards(ctx, deckId);

    await expect(
      recordReview(ctx, card.id, reviewed, { ...log, rating: null as unknown as 3 }),
    ).rejects.toThrow();

    expect((await listReviewCards(ctx, deckId))[0].state).toBe(0);
  });
});

describe('listQueueCardsByDeck', () => {
  it('groups queue fields by deck', async () => {
    const other = (await createDeck(ctx, { name: 'Spansk' })).id;
    await createNote(ctx, deckId, { front: 'hus', back: 'house' });
    await createNote(ctx, other, { front: 'casa', back: 'house' });

    const byDeck = await listQueueCardsByDeck(ctx);

    expect(byDeck.get(deckId)).toHaveLength(2);
    expect(byDeck.get(other)?.[0]).toMatchObject({ isNew: true, introducedAt: null });
  });
});

describe('resetDeckProgress', () => {
  it('makes the deck’s cards new again and deletes their history, leaving other decks alone', async () => {
    const other = (await createDeck(ctx, { name: 'Spansk' })).id;
    await createNote(ctx, deckId, { front: 'hus', back: 'house', tags: 'A1' });
    await createNote(ctx, other, { front: 'casa', back: 'house' });
    const [card] = await listReviewCards(ctx, deckId);
    const [otherCard] = await listReviewCards(ctx, other);
    await recordReview(ctx, card.id, reviewed, log);
    await recordReview(ctx, otherCard.id, reviewed, log);
    setTime(7000);

    await resetDeckProgress(ctx, deckId);

    const cards = await listReviewCards(ctx, deckId);
    expect(cards).toHaveLength(2);
    expect(cards[0]).toMatchObject({
      front: 'hus',
      tags: ['A1'],
      state: 0,
      scheduleStatus: 'new',
      due: 7000,
      lastReview: null,
      stability: 0,
      reps: 0,
      lapses: 0,
      isNew: true,
      introducedAt: null,
    });
    expect(await db.getAllAsync('SELECT card_id FROM review_logs', [])).toEqual([
      { card_id: otherCard.id },
    ]);
    expect((await listReviewCards(ctx, other))[0]).toMatchObject({ reps: 1, isNew: false });
  });
});
