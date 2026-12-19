import { type DeckInput, validateDeck } from '../domain/validation';
import type { RepoContext } from './types';

export interface Deck {
  id: string;
  name: string;
  frontLang: string | null;
  backLang: string | null;
  newPerDay: number;
  createdAt: number;
  updatedAt: number;
}

interface DeckRow {
  id: string;
  name: string;
  front_lang: string | null;
  back_lang: string | null;
  new_per_day: number;
  created_at: number;
  updated_at: number;
}

const COLUMNS = 'id, name, front_lang, back_lang, new_per_day, created_at, updated_at';

function toDeck(row: DeckRow): Deck {
  return {
    id: row.id,
    name: row.name,
    frontLang: row.front_lang,
    backLang: row.back_lang,
    newPerDay: row.new_per_day,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createDeck({ db, newId, now }: RepoContext, input: DeckInput): Promise<Deck> {
  const fields = validateDeck(input);
  const time = now();
  const deck: Deck = { id: newId(), ...fields, createdAt: time, updatedAt: time };

  await db.runAsync(`INSERT INTO decks (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?)`, [
    deck.id,
    deck.name,
    deck.frontLang,
    deck.backLang,
    deck.newPerDay,
    deck.createdAt,
    deck.updatedAt,
  ]);
  return deck;
}

export async function getDeck({ db }: RepoContext, id: string): Promise<Deck | null> {
  const row = await db.getFirstAsync<DeckRow>(`SELECT ${COLUMNS} FROM decks WHERE id = ?`, [id]);
  return row ? toDeck(row) : null;
}

/** All decks, sorted by name. */
export async function listDecks({ db }: RepoContext): Promise<Deck[]> {
  const rows = await db.getAllAsync<DeckRow>(
    `SELECT ${COLUMNS} FROM decks ORDER BY name COLLATE NOCASE, created_at`,
    [],
  );
  return rows.map(toDeck);
}

/** Replaces the deck's settings. Returns null when the deck does not exist. */
export async function updateDeck(
  context: RepoContext,
  id: string,
  input: DeckInput,
): Promise<Deck | null> {
  const fields = validateDeck(input);
  const { changes } = await context.db.runAsync(
    `UPDATE decks SET name = ?, front_lang = ?, back_lang = ?, new_per_day = ?, updated_at = ?
     WHERE id = ?`,
    [fields.name, fields.frontLang, fields.backLang, fields.newPerDay, context.now(), id],
  );
  return changes === 0 ? null : getDeck(context, id);
}

/** Deletes the deck. Later migrations cascade this to the deck's notes and cards. */
export async function deleteDeck({ db }: RepoContext, id: string): Promise<void> {
  await db.runAsync('DELETE FROM decks WHERE id = ?', [id]);
}
