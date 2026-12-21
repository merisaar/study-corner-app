import { ValidationError } from '../domain/validation';
import { createDeck } from './decks';
import { initDatabase } from './migrations';
import {
  createNote,
  deleteNote,
  getNote,
  importNotes,
  listNotePairs,
  listNotes,
  updateNote,
} from './notes';
import { listDeckTags } from './tags';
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

async function cardsOf(noteId: string) {
  return db.getAllAsync<{ id: string; direction: string; due: number; updated_at: number }>(
    'SELECT id, direction, due, updated_at FROM cards WHERE note_id = ? ORDER BY direction',
    [noteId],
  );
}

async function count(table: string) {
  const row = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`, []);
  return row?.n;
}

describe('createNote', () => {
  it('stores the note with sorted tags', async () => {
    const note = await createNote(ctx, deckId, {
      front: 'hus',
      back: 'house',
      example: 'Et rødt hus.',
      tags: 'noun A1',
    });

    expect(note).toEqual({
      id: expect.any(String),
      deckId,
      front: 'hus',
      back: 'house',
      example: 'Et rødt hus.',
      note: null,
      tags: ['A1', 'noun'],
      createdAt: 1000,
      updatedAt: 1000,
    });
    expect(await getNote(ctx, note.id)).toEqual(note);
  });

  it('creates a forward and a reverse card, both due now', async () => {
    const note = await createNote(ctx, deckId, { front: 'hus', back: 'house' });

    const cards = await cardsOf(note.id);
    expect(cards.map((card) => card.direction)).toEqual(['forward', 'reverse']);
    expect(cards.map((card) => card.due)).toEqual([1000, 1000]);
    expect(cards[0].id).not.toBe(cards[1].id);
  });

  it('round-trips accented and non-Latin text', async () => {
    const note = await createNote(ctx, deckId, {
      front: 'blåbærsyltetøy',
      back: 'черничный джем',
      note: '果酱 🫐',
      tags: 'mat',
    });

    expect(await getNote(ctx, note.id)).toMatchObject({
      front: 'blåbærsyltetøy',
      back: 'черничный джем',
      note: '果酱 🫐',
    });
  });

  it('shares one tag across decks, matched ignoring case', async () => {
    const other = await createDeck(ctx, { name: 'Other' });
    await createNote(ctx, deckId, { front: 'hus', back: 'house', tags: 'Noun' });
    const second = await createNote(ctx, other.id, { front: 'bil', back: 'car', tags: 'NOUN' });

    expect(await count('tags')).toBe(1);
    expect(second.tags).toEqual(['Noun']);
  });

  it('writes nothing when the deck does not exist', async () => {
    await expect(
      createNote(ctx, 'missing', { front: 'hus', back: 'house', tags: 'noun' }),
    ).rejects.toThrow();

    expect(await count('notes')).toBe(0);
    expect(await count('cards')).toBe(0);
    expect(await count('note_tags')).toBe(0);
  });

  it('rejects a note without a back', async () => {
    await expect(createNote(ctx, deckId, { front: 'hus', back: ' ' })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });
});

describe('listNotes', () => {
  it('lists only the deck’s notes, newest first', async () => {
    const other = await createDeck(ctx, { name: 'Other' });
    await createNote(ctx, deckId, { front: 'hus', back: 'house' });
    setTime(2000);
    await createNote(ctx, deckId, { front: 'bil', back: 'car' });
    await createNote(ctx, other.id, { front: 'katt', back: 'cat' });

    expect((await listNotes(ctx, deckId)).map((note) => note.front)).toEqual(['bil', 'hus']);
  });

  it('filters by tag ignoring case and keeps each note’s full tag list', async () => {
    await createNote(ctx, deckId, { front: 'hus', back: 'house', tags: 'noun A1' });
    await createNote(ctx, deckId, { front: 'gå', back: 'walk', tags: 'verb A1' });

    const nouns = await listNotes(ctx, deckId, { tag: 'NOUN' });

    expect(nouns.map((note) => note.front)).toEqual(['hus']);
    expect(nouns[0].tags).toEqual(['A1', 'noun']);
    expect(await listNotes(ctx, deckId, { tag: 'adjective' })).toEqual([]);
  });
});

describe('listDeckTags', () => {
  it('lists the tags used in a deck once each, sorted ignoring case', async () => {
    const other = await createDeck(ctx, { name: 'Other' });
    await createNote(ctx, deckId, { front: 'hus', back: 'house', tags: 'noun a1' });
    await createNote(ctx, deckId, { front: 'gå', back: 'walk', tags: 'verb A1' });
    await createNote(ctx, other.id, { front: 'bil', back: 'car', tags: 'transport' });

    expect(await listDeckTags(ctx, deckId)).toEqual(['a1', 'noun', 'verb']);
  });
});

describe('updateNote', () => {
  it('changes text and tags but keeps both cards as they were', async () => {
    const note = await createNote(ctx, deckId, { front: 'hus', back: 'hose', tags: 'noun' });
    const cardsBefore = await cardsOf(note.id);
    setTime(2000);

    const updated = await updateNote(ctx, note.id, {
      front: 'hus',
      back: 'house',
      note: 'et hus',
      tags: 'A1',
    });

    expect(updated).toEqual({
      ...note,
      back: 'house',
      note: 'et hus',
      tags: ['A1'],
      updatedAt: 2000,
    });
    expect(await cardsOf(note.id)).toEqual(cardsBefore);
  });

  it('moves the note to another deck and keeps its cards and their history', async () => {
    const otherDeck = (await createDeck(ctx, { name: 'Spansk' })).id;
    const note = await createNote(ctx, deckId, { front: 'hus', back: 'house', tags: 'noun' });
    await db.runAsync('UPDATE cards SET due = 5000 WHERE note_id = ?', [note.id]);
    const cardsBefore = await cardsOf(note.id);

    const moved = await updateNote(
      ctx,
      note.id,
      { front: 'hus', back: 'house', tags: 'noun' },
      otherDeck,
    );

    expect(moved?.deckId).toBe(otherDeck);
    expect(moved?.tags).toEqual(['noun']);
    expect(await cardsOf(note.id)).toEqual(cardsBefore);
    expect((await listNotes(ctx, deckId)).map((n) => n.id)).toEqual([]);
    expect((await listNotes(ctx, otherDeck)).map((n) => n.id)).toEqual([note.id]);
  });

  it('refuses to move a note to a deck that does not exist', async () => {
    const note = await createNote(ctx, deckId, { front: 'hus', back: 'house' });

    await expect(
      updateNote(ctx, note.id, { front: 'hus', back: 'house' }, 'missing'),
    ).rejects.toThrow();
    expect((await getNote(ctx, note.id))?.deckId).toBe(deckId);
  });

  it('returns null for a note that does not exist', async () => {
    expect(await updateNote(ctx, 'missing', { front: 'a', back: 'b' })).toBeNull();
    expect(await count('note_tags')).toBe(0);
  });
});

describe('deleteNote', () => {
  it('removes the note, both cards and its tag links', async () => {
    const keep = await createNote(ctx, deckId, { front: 'bil', back: 'car', tags: 'noun' });
    const note = await createNote(ctx, deckId, { front: 'hus', back: 'house', tags: 'noun' });

    await deleteNote(ctx, note.id);

    expect(await getNote(ctx, note.id)).toBeNull();
    expect(await cardsOf(note.id)).toEqual([]);
    expect(await count('note_tags')).toBe(1);
    expect(await getNote(ctx, keep.id)).not.toBeNull();
  });
});

describe('importNotes', () => {
  it('adds every note with both cards and its tags, keeping the order', async () => {
    const added = await importNotes(ctx, deckId, [
      { front: 'hus', back: 'house', tags: ['A1'] },
      { front: 'bil', back: 'car', example: 'En rød bil.' },
    ]);

    expect(added).toBe(2);
    const notes = await listNotes(ctx, deckId);
    // Newest first: the second row is 1 ms newer than the first.
    expect(notes.map((note) => [note.front, note.createdAt])).toEqual([
      ['bil', 1001],
      ['hus', 1000],
    ]);
    expect(notes[0].example).toBe('En rød bil.');
    expect(notes[1].tags).toEqual(['A1']);
    expect(await cardsOf(notes[0].id)).toHaveLength(2);
    expect(await listDeckTags(ctx, deckId)).toEqual(['A1']);
  });

  it('adds nothing when one note cannot be stored', async () => {
    const sameId = { ...ctx, newId: () => '00000000-0000-4000-8000-000000000099' };

    await expect(
      importNotes(sameId, deckId, [
        { front: 'hus', back: 'house' },
        { front: 'bil', back: 'car' },
      ]),
    ).rejects.toThrow();

    expect(await listNotes(ctx, deckId)).toEqual([]);
    expect(await db.getAllAsync('SELECT id FROM cards', [])).toEqual([]);
  });

  it('rejects the whole import when a row is invalid', async () => {
    await expect(
      importNotes(ctx, deckId, [
        { front: 'hus', back: 'house' },
        { front: 'bil', back: ' ' },
      ]),
    ).rejects.toThrow(ValidationError);
    expect(await listNotes(ctx, deckId)).toEqual([]);
  });
});

describe('listNotePairs', () => {
  it("lists the deck's fronts and backs", async () => {
    const other = (await createDeck(ctx, { name: 'Spansk' })).id;
    await createNote(ctx, deckId, { front: 'hus', back: 'house' });
    await createNote(ctx, other, { front: 'casa', back: 'house' });

    expect(await listNotePairs(ctx, deckId)).toEqual([{ front: 'hus', back: 'house' }]);
  });
});
