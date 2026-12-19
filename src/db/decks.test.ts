import { ValidationError } from '../domain/validation';
import { createDeck, deleteDeck, getDeck, listDecks, updateDeck } from './decks';
import { initDatabase } from './migrations';
import { createNote } from './notes';
import { createTestContext, createTestDb, type TestDb } from './testing/testDb';
import type { RepoContext } from './types';

let db: TestDb;
let ctx: RepoContext;
let setTime: (value: number) => void;

beforeEach(async () => {
  db = createTestDb();
  await initDatabase(db);
  ({ context: ctx, setTime } = createTestContext(db, 1000));
});

afterEach(() => {
  db.close();
});

async function count(table: string) {
  const row = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`, []);
  return row?.n;
}

describe('decks repository', () => {
  it('creates a deck with defaults and reads it back', async () => {
    const deck = await createDeck(ctx, { name: 'Norsk' });

    expect(deck).toEqual({
      id: expect.any(String),
      name: 'Norsk',
      frontLang: null,
      backLang: null,
      newPerDay: 10,
      createdAt: 1000,
      updatedAt: 1000,
    });
    expect(await getDeck(ctx, deck.id)).toEqual(deck);
  });

  it('returns null for a deck that does not exist', async () => {
    expect(await getDeck(ctx, 'missing')).toBeNull();
  });

  it('rejects invalid input without writing anything', async () => {
    await expect(createDeck(ctx, { name: ' ' })).rejects.toBeInstanceOf(ValidationError);
    expect(await count('decks')).toBe(0);
  });

  it('lists decks by name ignoring case', async () => {
    await createDeck(ctx, { name: 'spanish' });
    await createDeck(ctx, { name: 'Norsk' });
    await createDeck(ctx, { name: 'German' });

    expect((await listDecks(ctx)).map((deck) => deck.name)).toEqual([
      'German',
      'Norsk',
      'spanish',
    ]);
  });

  it('updates settings and the update time', async () => {
    const deck = await createDeck(ctx, { name: 'Norsk' });
    setTime(2000);

    const updated = await updateDeck(ctx, deck.id, {
      name: 'Norwegian',
      frontLang: 'nb-NO',
      backLang: 'en',
      newPerDay: 20,
    });

    expect(updated).toEqual({
      ...deck,
      name: 'Norwegian',
      frontLang: 'nb-NO',
      backLang: 'en',
      newPerDay: 20,
      updatedAt: 2000,
    });
    expect(await getDeck(ctx, deck.id)).toEqual(updated);
  });

  it('returns null when updating a deck that does not exist', async () => {
    expect(await updateDeck(ctx, 'missing', { name: 'Deck' })).toBeNull();
  });

  it('deletes only the chosen deck', async () => {
    const deck = await createDeck(ctx, { name: 'Norsk' });
    const other = await createDeck(ctx, { name: 'Other' });

    await deleteDeck(ctx, deck.id);

    expect(await getDeck(ctx, deck.id)).toBeNull();
    expect(await listDecks(ctx)).toEqual([other]);
  });

  it('deletes a deck with its notes, cards and tag links', async () => {
    const deck = await createDeck(ctx, { name: 'Norsk' });
    const other = await createDeck(ctx, { name: 'Other' });
    await createNote(ctx, deck.id, { front: 'hus', back: 'house', tags: 'noun' });
    await createNote(ctx, other.id, { front: 'bil', back: 'car', tags: 'noun' });

    await deleteDeck(ctx, deck.id);

    expect(await count('notes')).toBe(1);
    expect(await count('cards')).toBe(2);
    expect(await count('note_tags')).toBe(1);
  });
});
