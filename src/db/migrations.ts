import type { Db } from './types';

/**
 * Numbered schema migrations. Migration N moves the database from
 * `PRAGMA user_version` N - 1 to N. Never edit one that has shipped; add a new one.
 */
export const migrations: readonly string[] = [
  // 1: decks
  `
  CREATE TABLE decks (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    front_lang TEXT,
    back_lang TEXT,
    new_per_day INTEGER NOT NULL DEFAULT 10 CHECK (new_per_day >= 0),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // 2: notes, their forward and reverse cards, and tags shared across decks.
  // Tags match on name_key (lowercased in code) because SQLite's NOCASE folds only ASCII.
  `
  CREATE TABLE notes (
    id TEXT PRIMARY KEY NOT NULL,
    deck_id TEXT NOT NULL REFERENCES decks (id) ON DELETE CASCADE,
    front TEXT NOT NULL,
    back TEXT NOT NULL,
    example TEXT,
    note TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX notes_deck_id ON notes (deck_id);

  CREATE TABLE cards (
    id TEXT PRIMARY KEY NOT NULL,
    note_id TEXT NOT NULL REFERENCES notes (id) ON DELETE CASCADE,
    direction TEXT NOT NULL CHECK (direction IN ('forward', 'reverse')),
    due INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    UNIQUE (note_id, direction)
  );
  CREATE INDEX cards_due ON cards (due);

  CREATE TABLE tags (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL UNIQUE
  );

  CREATE TABLE note_tags (
    note_id TEXT NOT NULL REFERENCES notes (id) ON DELETE CASCADE,
    tag_id TEXT NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    PRIMARY KEY (note_id, tag_id)
  );
  CREATE INDEX note_tags_tag_id ON note_tags (tag_id);
  `,
];

/** Brings the schema up to date. Each migration runs in its own transaction. */
export async function migrate(db: Db, all: readonly string[] = migrations): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;

  if (current > all.length) {
    throw new Error(
      `Database schema version ${current} is newer than this app supports (${all.length}).`,
    );
  }

  for (let version = current + 1; version <= all.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(all[version - 1]);
      // PRAGMA does not accept bound parameters; version is a trusted integer.
      await db.execAsync(`PRAGMA user_version = ${version}`);
    });
  }
}

/** Connection settings plus migrations; run once after opening the database. */
export async function initDatabase(db: Db): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrate(db);
}
