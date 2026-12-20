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
  // 3: FSRS state on cards and the review log. Field names follow the ts-fsrs 6
  // default scheduler (FSRS-7); state 0 = New. Times are epoch ms; days are fractional.
  `
  ALTER TABLE cards ADD COLUMN state INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE cards ADD COLUMN schedule_status TEXT NOT NULL DEFAULT 'new';
  ALTER TABLE cards ADD COLUMN stability REAL NOT NULL DEFAULT 0;
  ALTER TABLE cards ADD COLUMN stability_fast REAL NOT NULL DEFAULT 0;
  ALTER TABLE cards ADD COLUMN difficulty REAL NOT NULL DEFAULT 0;
  ALTER TABLE cards ADD COLUMN scheduled_days REAL NOT NULL DEFAULT 0;
  ALTER TABLE cards ADD COLUMN learning_step INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE cards ADD COLUMN reps INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE cards ADD COLUMN lapses INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE cards ADD COLUMN last_review INTEGER;

  CREATE TABLE review_logs (
    id TEXT PRIMARY KEY NOT NULL,
    card_id TEXT NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
    rating INTEGER NOT NULL,
    reviewed_at INTEGER NOT NULL,
    state INTEGER NOT NULL,
    schedule_status TEXT NOT NULL,
    due INTEGER NOT NULL,
    last_review INTEGER,
    stability REAL NOT NULL,
    stability_fast REAL NOT NULL,
    difficulty REAL NOT NULL,
    scheduled_days REAL NOT NULL,
    learning_step INTEGER NOT NULL
  );
  CREATE INDEX review_logs_card_id ON review_logs (card_id);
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
