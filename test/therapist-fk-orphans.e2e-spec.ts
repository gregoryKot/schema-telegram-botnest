// Миграция FK на базе, где уже есть строки без аккаунта: сироту она обязана
// оставить на месте, а не упасть (крашлуп прода) и не удалить. DDL в Postgres
// транзакционный — всё откатывается.
import { readFileSync } from 'fs';
import { join } from 'path';
import { Client } from 'pg';

const SQL = readFileSync(
  join(
    process.cwd(),
    'prisma/migrations/20261223180000_therapist_side_fk/migration.sql',
  ),
  'utf8',
);
const GONE = '775000001'; // такого User нет
const ALIVE = '775000002';
const FK = 'TherapistCustomMode_therapistId_fkey';

describe('миграция FK терапевта поверх сирот', () => {
  let db: Client;
  const insertMode = (therapistId: string) =>
    db.query(
      'INSERT INTO "TherapistCustomMode" ("therapistId", name) VALUES ($1, $2)',
      [therapistId, 'x'],
    );
  const modesOf = async (therapistId: string) =>
    (
      await db.query(
        'SELECT 1 FROM "TherapistCustomMode" WHERE "therapistId" = $1',
        [therapistId],
      )
    ).rowCount;
  const validated = async (name: string) =>
    (
      await db.query<{ convalidated: boolean }>(
        'SELECT convalidated FROM pg_constraint WHERE conname = $1',
        [name],
      )
    ).rows[0]?.convalidated;

  beforeEach(async () => {
    db = new Client({ connectionString: process.env.DATABASE_URL });
    await db.connect();
    await db.query('BEGIN');
    await db.query(`ALTER TABLE "TherapistCustomMode" DROP CONSTRAINT "${FK}"`);
    await db.query('INSERT INTO "User" (id) VALUES ($1)', [ALIVE]);
  });
  afterEach(async () => {
    await db.query('ROLLBACK');
    await db.end();
  });

  it('сирота остаётся, FK стоит NOT VALID, повтор миграции не падает', async () => {
    await insertMode(GONE);
    await db.query(SQL);
    await db.query(SQL);
    expect(await modesOf(GONE)).toBe(1);
    expect(await validated(FK)).toBe(false);
    expect(await validated('ModeMap_therapistId_fkey')).toBe(true);
    await expect(insertMode(GONE)).rejects.toThrow(FK);
  });

  it('без сирот FK проверен, удаление терапевта каскадом чистит его строки', async () => {
    await insertMode(ALIVE);
    await db.query(SQL);
    expect(await validated(FK)).toBe(true);
    await db.query('DELETE FROM "User" WHERE id = $1', [ALIVE]);
    expect(await modesOf(ALIVE)).toBe(0);
  });
});
