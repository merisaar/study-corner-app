import { tagKey } from '../domain/tags';
import type { RepoContext } from './types';

/**
 * Replaces a note's tags. Tags are shared across decks, so an existing tag
 * with the same key is reused. Call inside the caller's transaction.
 */
export async function setNoteTags(
  { db, newId }: RepoContext,
  noteId: string,
  names: readonly string[],
): Promise<void> {
  await db.runAsync('DELETE FROM note_tags WHERE note_id = ?', [noteId]);

  for (const name of names) {
    const key = tagKey(name);
    await db.runAsync(
      'INSERT INTO tags (id, name, name_key) VALUES (?, ?, ?) ON CONFLICT (name_key) DO NOTHING',
      [newId(), name, key],
    );
    await db.runAsync(
      'INSERT INTO note_tags (note_id, tag_id) SELECT ?, id FROM tags WHERE name_key = ?',
      [noteId, key],
    );
  }
}

/** Tag names used by at least one note in the deck, sorted ignoring case. */
export async function listDeckTags({ db }: RepoContext, deckId: string): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    `SELECT DISTINCT t.name, t.name_key FROM tags t
     JOIN note_tags nt ON nt.tag_id = t.id
     JOIN notes n ON n.id = nt.note_id
     WHERE n.deck_id = ?
     ORDER BY t.name_key`,
    [deckId],
  );
  return rows.map((row) => row.name);
}
