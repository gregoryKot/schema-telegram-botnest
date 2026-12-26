// Таблицы терапевта о клиенте, переезжающие при слиянии (merge-therapist-side.ts).
// `unique` — колонки unique-ключа таблицы: строка source, чей ключ после
// переезда уже есть у target, удаляется до UPDATE (побеждает target).
import { Prisma } from '@prisma/client';

export const THERAPIST_SIDE_TABLES: {
  table: Prisma.Sql;
  unique?: readonly string[];
}[] = [
  { table: Prisma.raw('"ModeMap"') },
  { table: Prisma.raw('"TherapyPlanItem"') },
  { table: Prisma.raw('"TherapyPath"'), unique: ['therapistId', 'clientId'] },
  { table: Prisma.raw('"FullConcept"'), unique: ['therapistId', 'clientId'] },
  {
    table: Prisma.raw('"GuideMark"'),
    unique: ['therapistId', 'clientId', 'address', 'fragmentKey'],
  },
];

/** Имена для whitelist идентификаторов merge.service.ts (KNOWN_TABLES). */
export const THERAPIST_SIDE_TABLE_NAMES = [
  'ModeMap',
  'TherapyPlanItem',
  'TherapyPath',
  'TherapyPathPhase',
  'FullConcept',
  'GuideMark',
  'TherapistCustomMode',
] as const;
