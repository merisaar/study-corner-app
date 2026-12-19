import { randomUUID } from 'expo-crypto';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useMemo } from 'react';

import { initDatabase } from './migrations';
import type { RepoContext } from './types';

export const DATABASE_NAME = 'studycorner.db';

/** Opens the on-device database and brings its schema up to date before rendering children. */
export function DatabaseProvider({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase}>
      {children}
    </SQLiteProvider>
  );
}

/** The repository context for screens below DatabaseProvider. */
export function useRepoContext(): RepoContext {
  const db = useSQLiteContext();
  return useMemo(() => ({ db, newId: randomUUID, now: Date.now }), [db]);
}
