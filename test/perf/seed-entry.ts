// Синтетика чтений входа в приложение (scenarios-entry.ts): «Мой путь» и
// достижения читают эти таблицы, пустыми их план ничего бы не доказывал.
import {
  MODE_IDS,
  PERF_ID_BASE as B,
  PERF_PROFILE as P,
  SCHEMA_IDS,
} from './seed-profile';
import { NEED_IDS } from '../../src/bot/bot.service';
import { at1, pick, series, tsBack } from './seed-sql';
import { buildSteps as baseSteps } from './seed-steps';

export { THERAPY_AFTER } from './seed-steps';

type Steps = Record<string, string | string[]>;

// «Мой путь»: заметки, планы и быстрые практики растут с каждым действием;
// карточки схем и режимов — по 6 на человека.
const ENTRY = {
  note: 100_000,
  practicePlan: 100_000,
  practiceSession: 100_000,
  userSchemaNote: 60_000,
  userModeNote: 60_000,
  pair: 5_000,
};

export const buildSteps = (a: string): Steps =>
  withEntryContour(a, baseSteps(a));

function withEntryContour(a: string, steps: Steps): Steps {
  const U = P.users;
  const day = (i: string) =>
    `to_char((${a}::date - (${i})::int)::timestamp, 'YYYY-MM-DD')`;
  // unique(userId, x): номер строки раскладывается на (человек, x) без повторов.
  const user = `${B} + 1 + (((g.i - 1) % ${U}) * 4999) % ${U}`;
  const slot = `(g.i - 1) / ${U}`;

  steps.Note = `INSERT INTO "Note"("userId","date","text")
SELECT ${user}, ${day(slot)}, 'perf note' FROM ${series(ENTRY.note)}`;
  steps.PracticePlan = `INSERT INTO "PracticePlan"("userId","needId","practiceText","scheduledDate","done","checkedAt","createdAt")
SELECT ${pick('g.i', 11)}, ${at1(NEED_IDS, 'g.i')}, 'perf plan', ${day('g.i % 365')},
  g.i % 3 > 0, ${tsBack(a, 'g.i', 365)}, ${tsBack(a, 'g.i', 365)}
FROM ${series(ENTRY.practicePlan)}`;
  steps.PracticeSession = `INSERT INTO "PracticeSession"("userId","tool","createdAt")
SELECT ${pick('g.i', 12)}, ${at1(['breathing', 'grounding', 'stop'], 'g.i')}, ${tsBack(a, 'g.i', 365)}
FROM ${series(ENTRY.practiceSession)}`;
  steps.UserSchemaNote = `INSERT INTO "UserSchemaNote"("userId","schemaId","triggers","updatedAt")
SELECT ${user}, (ARRAY['${SCHEMA_IDS.join("','")}'])[1 + ${slot}], 'perf', ${tsBack(a, 'g.i', 365)}
FROM ${series(ENTRY.userSchemaNote)}`;
  steps.UserModeNote = `INSERT INTO "UserModeNote"("userId","modeId","triggers","updatedAt")
SELECT ${user}, (ARRAY['${MODE_IDS.join("','")}'])[1 + ${slot}], 'perf', ${tsBack(a, 'g.i', 365)}
FROM ${series(ENTRY.userModeNote)}`;
  // Пара людей уникальна (Pair_active_users_key): у первых ста — по 50 пар.
  steps.Pair = `INSERT INTO "Pair"("code","userId1","userId2","status","createdAt")
SELECT 'perf-pair-' || g.i, ${B} + 1 + (g.i % 100), ${B} + 101 + g.i,
  (CASE WHEN g.i % 4 = 0 THEN 'pending' ELSE 'active' END)::"RelationStatus", ${tsBack(a, 'g.i', 365)}
FROM ${series(ENTRY.pair)}`;
  return steps;
}
