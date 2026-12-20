import { initDatabase, migrate, migrations } from './migrations';
import { createTestDb, type TestDb } from './testing/testDb';

let db: TestDb;

beforeEach(() => {
  db = createTestDb();
});

afterEach(() => {
  db.close();
});

async function userVersion() {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  return row?.user_version;
}

async function tableNames() {
  const rows = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    [],
  );
  return rows.map((row) => row.name);
}

describe('migrate', () => {
  it('creates the tables and records the schema version', async () => {
    await migrate(db);

    expect(await userVersion()).toBe(migrations.length);
    expect(await tableNames()).toEqual([
      'cards',
      'decks',
      'note_tags',
      'notes',
      'review_logs',
      'tags',
    ]);
  });

  it('does nothing when the schema is already up to date', async () => {
    await migrate(db);
    await migrate(db);

    expect(await userVersion()).toBe(migrations.length);
  });

  it('runs only the migrations that are missing', async () => {
    await migrate(db, ['CREATE TABLE a (id TEXT);']);
    await migrate(db, ['CREATE TABLE a (id TEXT);', 'CREATE TABLE b (id TEXT);']);

    expect(await userVersion()).toBe(2);
    expect(await tableNames()).toEqual(['a', 'b']);
  });

  it('rolls back a failing migration and keeps the previous version', async () => {
    await migrate(db, ['CREATE TABLE a (id TEXT);']);

    await expect(
      migrate(db, ['CREATE TABLE a (id TEXT);', 'CREATE TABLE b (id TEXT); NOT VALID SQL;']),
    ).rejects.toThrow();

    expect(await userVersion()).toBe(1);
    expect(await tableNames()).toEqual(['a']);
  });

  it('refuses a database written by a newer app version', async () => {
    await db.execAsync(`PRAGMA user_version = ${migrations.length + 1}`);

    await expect(migrate(db)).rejects.toThrow('newer than this app supports');
  });
});

describe('initDatabase', () => {
  it('turns on foreign keys', async () => {
    await initDatabase(db);

    const row = await db.getFirstAsync<{ foreign_keys: number }>('PRAGMA foreign_keys', []);
    expect(row?.foreign_keys).toBe(1);
    expect(await userVersion()).toBe(migrations.length);
  });
});
