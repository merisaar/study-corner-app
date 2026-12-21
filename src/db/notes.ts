import { tagKey } from '../domain/tags';
import { type NoteFields, type NoteInput, validateNote } from '../domain/validation';
import { setNoteTags } from './tags';
import type { RepoContext, SqlValue } from './types';

export interface Note {
  id: string;
  deckId: string;
  front: string;
  back: string;
  example: string | null;
  note: string | null;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

interface NoteRow {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  example: string | null;
  note: string | null;
  created_at: number;
  updated_at: number;
}

const COLUMNS = 'n.id, n.deck_id, n.front, n.back, n.example, n.note, n.created_at, n.updated_at';

/** Every note has exactly these two cards. */
export const CARD_DIRECTIONS = ['forward', 'reverse'] as const;
export type CardDirection = (typeof CARD_DIRECTIONS)[number];

/** Loads notes matching `where` together with their tags. */
async function queryNotes({ db }: RepoContext, where: string, params: SqlValue[]): Promise<Note[]> {
  const rows = await db.getAllAsync<NoteRow>(
    `SELECT ${COLUMNS} FROM notes n WHERE ${where} ORDER BY n.created_at DESC, n.id`,
    params,
  );
  const tagRows = await db.getAllAsync<{ note_id: string; name: string }>(
    `SELECT nt.note_id, t.name FROM note_tags nt
     JOIN tags t ON t.id = nt.tag_id
     JOIN notes n ON n.id = nt.note_id
     WHERE ${where}
     ORDER BY t.name_key`,
    params,
  );

  const tagsByNote = new Map<string, string[]>();
  for (const { note_id, name } of tagRows) {
    tagsByNote.set(note_id, [...(tagsByNote.get(note_id) ?? []), name]);
  }

  return rows.map((row) => ({
    id: row.id,
    deckId: row.deck_id,
    front: row.front,
    back: row.back,
    example: row.example,
    note: row.note,
    tags: tagsByNote.get(row.id) ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

/** Adds a note with its forward and reverse cards and its tags, in one transaction. */
export async function createNote(
  context: RepoContext,
  deckId: string,
  input: NoteInput,
): Promise<Note> {
  const fields = validateNote(input);
  let id = '';
  await context.db.withTransactionAsync(async () => {
    id = await insertNote(context, deckId, fields, context.now());
  });
  return (await getNote(context, id)) as Note;
}

/** Inserts a validated note, its two cards and its tags. Call inside a transaction. */
async function insertNote(
  context: RepoContext,
  deckId: string,
  fields: NoteFields,
  time: number,
): Promise<string> {
  const { db, newId } = context;
  const id = newId();
  await db.runAsync(
    `INSERT INTO notes (id, deck_id, front, back, example, note, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, deckId, fields.front, fields.back, fields.example, fields.note, time, time],
  );
  for (const direction of CARD_DIRECTIONS) {
    await db.runAsync(
      'INSERT INTO cards (id, note_id, direction, due, updated_at) VALUES (?, ?, ?, ?, ?)',
      [newId(), id, direction, time, time],
    );
  }
  await setNoteTags(context, id, fields.tags);
  return id;
}

/**
 * Adds many notes in one transaction: all of them or none (SPEC.md §4.4).
 * Each note is 1 ms newer than the one before, so they keep the paste's order.
 */
export async function importNotes(
  context: RepoContext,
  deckId: string,
  inputs: readonly NoteInput[],
): Promise<number> {
  const all = inputs.map(validateNote);
  const start = context.now();
  await context.db.withTransactionAsync(async () => {
    for (const [index, fields] of all.entries()) {
      await insertNote(context, deckId, fields, start + index);
    }
  });
  return all.length;
}

export async function getNote(context: RepoContext, id: string): Promise<Note | null> {
  const [note] = await queryNotes(context, 'n.id = ?', [id]);
  return note ?? null;
}

/** The deck's notes, newest first, optionally only those with the given tag. */
export async function listNotes(
  context: RepoContext,
  deckId: string,
  filter: { tag?: string } = {},
): Promise<Note[]> {
  if (filter.tag === undefined) return queryNotes(context, 'n.deck_id = ?', [deckId]);

  return queryNotes(
    context,
    `n.deck_id = ? AND EXISTS (
       SELECT 1 FROM note_tags ft JOIN tags f ON f.id = ft.tag_id
       WHERE ft.note_id = n.id AND f.name_key = ?)`,
    [deckId, tagKey(filter.tag)],
  );
}

/**
 * Replaces the note's text and tags. Its cards, and so its scheduling
 * history, stay as they are. Returns null when the note does not exist.
 */
/**
 * Changes a note's text and tags, and moves it to `deckId` when given. Cards hang
 * off the note, not the deck, so a move keeps both cards and their review history.
 */
export async function updateNote(
  context: RepoContext,
  id: string,
  input: NoteInput,
  deckId?: string,
): Promise<Note | null> {
  const { db, now } = context;
  const fields = validateNote(input);
  let found = false;

  await db.withTransactionAsync(async () => {
    const { changes } = await db.runAsync(
      `UPDATE notes SET deck_id = coalesce(?, deck_id), front = ?, back = ?, example = ?, note = ?,
        updated_at = ? WHERE id = ?`,
      [deckId ?? null, fields.front, fields.back, fields.example, fields.note, now(), id],
    );
    found = changes > 0;
    if (found) await setNoteTags(context, id, fields.tags);
  });

  return found ? getNote(context, id) : null;
}

/** Deletes the note together with both of its cards. */
export async function deleteNote({ db }: RepoContext, id: string): Promise<void> {
  await db.runAsync('DELETE FROM notes WHERE id = ?', [id]);
}

/** The deck's notes as front/back pairs, for spotting duplicates. */
export async function listNotePairs(
  { db }: RepoContext,
  deckId: string,
): Promise<{ front: string; back: string }[]> {
  return db.getAllAsync('SELECT front, back FROM notes WHERE deck_id = ?', [deckId]);
}
