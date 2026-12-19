// Jest stand-in for expo-sqlite: each SQLiteProvider gets a fresh in-memory
// database on Node's built-in SQLite, so screen tests run the real SQL.
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { createTestDb, type TestDb } from '../src/db/testing/testDb';

const DatabaseContext = createContext<TestDb | null>(null);

export function SQLiteProvider({
  children,
  onInit,
}: {
  children: ReactNode;
  databaseName: string;
  onInit?: (db: TestDb) => Promise<void>;
}) {
  const [db, setDb] = useState<TestDb | null>(null);

  useEffect(() => {
    const instance = createTestDb();
    let active = true;
    Promise.resolve(onInit?.(instance)).then(() => {
      if (active) setDb(instance);
    });
    return () => {
      active = false;
      instance.close();
    };
  }, [onInit]);

  return db ? <DatabaseContext.Provider value={db}>{children}</DatabaseContext.Provider> : null;
}

export function useSQLiteContext(): TestDb {
  const db = useContext(DatabaseContext);
  if (!db) throw new Error('useSQLiteContext must be used inside SQLiteProvider');
  return db;
}
