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
