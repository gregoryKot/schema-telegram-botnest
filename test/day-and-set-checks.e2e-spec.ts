// CHECK на календарные дни и закрытые наборы: набор в базе совпадает с константой
// кода (№4), чужое значение не пишется, миграция поверх старых плохих строк их не
// трогает. DDL в Postgres транзакционный — всё откатывается.
import { readFileSync } from 'fs';
import { join } from 'path';
import { Client } from 'pg';
import { SUB_PERIODS } from '../src/booking/booking.config';
import { BROADCAST_KINDS } from '../src/bot/ads-consent.service';
import { ACTIVITY_SOURCES } from '../src/bot/app-activity';
import { POST_SOURCES } from '../src/bot/healthy-adult.pool-rate';
import { DONATION_SOURCES } from '../src/donation/donation.dto';
import { ADDRESS_FORMS } from '../src/notification/address-form';
import { BROADCAST_STATUSES } from '../src/telegram/telegram.broadcast';
import {
  CUSTOM_MODE_NODE_TYPES,
  MODE_MAP_KINDS,
} from '../src/therapy/mode-map-kinds';
import { PLAN_STATUSES } from '../src/therapy/therapy-plan.types';

const SQL = readFileSync(
  join(
    process.cwd(),
    'prisma/migrations/20261223200000_day_and_set_checks/migration.sql',
  ),
  'utf8',
);
const USER = '776000001';
const FORM = 'User_addressForm_check';
const DAY = 'Rating_date_check';

const SETS: Record<string, readonly string[]> = {
  TherapyPlanItem_status_check: PLAN_STATUSES,
  TherapistCustomMode_nodeType_check: CUSTOM_MODE_NODE_TYPES,
  ModeMap_kind_check: MODE_MAP_KINDS,
  Subscription_period_check: SUB_PERIODS,
  Donation_source_check: DONATION_SOURCES,
  AppActivity_source_check: ACTIVITY_SOURCES,
  HealthyAdultPost_source_check: POST_SOURCES,
  BroadcastRun_kind_check: BROADCAST_KINDS,
  BroadcastRun_status_check: BROADCAST_STATUSES,
  [FORM]: ADDRESS_FORMS,
};
const DAYS = [
  DAY,
  'Note_date_check',
  'GratitudeDiaryEntry_date_check',
  'AppActivity_date_check',
  'TherapistNote_date_check',
  'PracticePlan_scheduledDate_check',
  'UserTask_dueDate_check',
  'TherapyPath_startDate_check',
  'TherapyRelation_therapyStartDate_check',
  'User_notifyNextRemindDate_check',
  'User_notifySkipAckDate_check',
  'User_notifyLastEvalDate_check',
  'User_notifyLastFillDate_check',
];

describe('CHECK на календарные дни и закрытые наборы', () => {
  let db: Client;
  const definition = async (name: string) =>
    (
      await db.query<{ def: string }>(
        'SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = $1 AND convalidated',
        [name],
      )
    ).rows[0]?.def;
  const rate = (date: string) =>
    db.query(
      'INSERT INTO "Rating" ("userId", date, "needId", value) VALUES ($1, $2, $3, 5)',
      [USER, date, 'attachment'],
    );

  beforeEach(async () => {
    db = new Client({ connectionString: process.env.DATABASE_URL });
    await db.connect();
    await db.query('BEGIN');
    await db.query('INSERT INTO "User" (id) VALUES ($1)', [USER]);
  });
  afterEach(async () => {
    await db.query('ROLLBACK');
    await db.end();
  });

  it.each(Object.entries(SETS))('%s: набор как в коде', async (name, set) => {
    const def = (await definition(name)) ?? '';
    const values = (/'\{([^}]*)\}'/.exec(def)?.[1] ?? '').split(',');
    expect(values.sort()).toEqual([...set].sort());
  });

  it.each(DAYS)('%s: формат YYYY-MM-DD', async (name) => {
    expect(await definition(name)).toContain('^[0-9]{4}-[0-9]{2}-[0-9]{2}$');
  });

  it('день пишется, строка другого вида — нет', async () => {
    await rate('2026-12-23');
    await expect(rate('2026-12-24T00:00:00')).rejects.toThrow(DAY);
  });

  it('чужое значение набора не пишется, пустое (не выбрано) — можно', async () => {
    await db.query('UPDATE "User" SET "addressForm" = NULL WHERE id = $1', [
      USER,
    ]);
    await expect(
      db.query('UPDATE "User" SET "addressForm" = $2 WHERE id = $1', [
        USER,
        'you',
      ]),
    ).rejects.toThrow(FORM);
  });

  it('старая плохая строка цела и сохраняется, остальные CHECK стоят', async () => {
    await db.query(`ALTER TABLE "User" DROP CONSTRAINT "${FORM}"`);
    await db.query(`ALTER TABLE "Rating" DROP CONSTRAINT "${DAY}"`);
    await db.query('UPDATE "User" SET "addressForm" = $2 WHERE id = $1', [
      USER,
      'you',
    ]);
    await db.query(SQL);
    await db.query(SQL);
    expect(await definition(FORM)).toBeUndefined();
    expect(await definition(DAY)).toBeDefined();
    const { rows } = await db.query<{ addressForm: string }>(
      'UPDATE "User" SET "disclaimerAccepted" = true WHERE id = $1 RETURNING "addressForm"',
      [USER],
    );
    expect(rows[0].addressForm).toBe('you');
  });
});
