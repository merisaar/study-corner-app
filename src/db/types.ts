/**
 * The subset of expo-sqlite's async database API that the repositories use.
 * Keeping it this small lets tests run the same SQL on Node's built-in SQLite
 * and leaves room for another storage backend later (SPEC.md section 5).
 */
export type SqlValue = string | number | null;

export interface Db {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlValue[]): Promise<{ changes: number }>;
  getFirstAsync<T>(source: string, params: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, params: SqlValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

/** What every repository needs: the database, an ID source and a clock. */
export interface RepoContext {
  db: Db;
  /** Returns a new UUID. */
  newId: () => string;
  /** Returns the current time in epoch milliseconds (UTC). */
  now: () => number;
}
