import type { Db, RepoContext, SqlValue } from '../types';

/** Test-only adapter: runs the repositories' SQL on Node's built-in SQLite. */
interface Statement {
  run(...params: SqlValue[]): { changes: number | bigint };
  get(...params: SqlValue[]): unknown;
  all(...params: SqlValue[]): unknown[];
}

interface RawDatabase {
  exec(source: string): void;
  prepare(source: string): Statement;
  close(): void;
}

// Loaded with require so the app's TypeScript config needs no Node types.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => RawDatabase;
};

export type TestDb = Db & { close(): void };

export function createTestDb(): TestDb {
  const raw = new DatabaseSync(':memory:');

  return {
    async execAsync(source) {
      raw.exec(source);
    },
    async runAsync(source, params) {
      const result = raw.prepare(source).run(...params);
      return { changes: Number(result.changes) };
    },
    async getFirstAsync<T>(source: string, params: SqlValue[]) {
      return (raw.prepare(source).get(...params) ?? null) as T | null;
    },
    async getAllAsync<T>(source: string, params: SqlValue[]) {
      return raw.prepare(source).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      raw.close();
    },
  };
}

/** A repository context with predictable IDs and a clock the test controls. */
export function createTestContext(db: Db, start = Date.UTC(2026, 0, 1)) {
  let counter = 0;
  let time = start;
  const context: RepoContext = {
    db,
    newId: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
    now: () => time,
  };
  return {
    context,
    setTime(value: number) {
      time = value;
    },
  };
}
