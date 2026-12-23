import { Prisma } from '@prisma/client';
import type { NotificationType } from '../notification/notification.types';

// Разные поводы под одним типом (свой taskId, свой вход в аккаунт) — не дубли.
const EVENT_TYPES: NotificationType[] = [
  'task_assigned',
  'ysq_requested',
  'security_notice',
];
// Раз в жизни аккаунта: полученное одним аккаунтом не повторяется другому.
const ONCE_TYPES: NotificationType[] = [
  'onboarding_1',
  'onboarding_3',
  'onboarding_7',
  'streak_7',
  'streak_14',
  'streak_30',
  'anniversary_30',
  'anniversary_60',
  'anniversary_90',
];

// Напоминания о плане ближе этого — один день (UTC-дата режет местные сутки).
const SAME_DAY_SEC = 12 * 60 * 60;

/**
 * До переноса userId снимает дубли очереди: из двух ждущих одного типа остаётся
 * строка target (у practice_reminder слот — ещё и близкое время отправки).
 */
export async function dedupNotifications(
  tx: Pick<Prisma.TransactionClient, '$executeRaw'>,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  const cancel = Prisma.sql`UPDATE "ScheduledNotification" s
    SET "cancelledAt" = ${new Date()}, "payload" = NULL
    WHERE s."sentAt" IS NULL AND s."cancelledAt" IS NULL`;

  await tx.$executeRaw(Prisma.sql`${cancel}
    AND s."userId" IN (${sourceId}, ${targetId})
    AND s."type" IN (${Prisma.join(ONCE_TYPES)})
    AND EXISTS (
      SELECT 1 FROM "ScheduledNotification" o
      WHERE o."userId" IN (${sourceId}, ${targetId}) AND o."userId" <> s."userId"
        AND o."type" = s."type" AND o."sentAt" IS NOT NULL
    )`);

  await tx.$executeRaw(Prisma.sql`${cancel}
    AND s."userId" = ${sourceId}
    AND s."type" NOT IN (${Prisma.join(EVENT_TYPES)})
    AND EXISTS (
      SELECT 1 FROM "ScheduledNotification" t
      WHERE t."userId" = ${targetId} AND t."type" = s."type"
        AND t."sentAt" IS NULL AND t."cancelledAt" IS NULL
        AND (s."type" <> 'practice_reminder'
          OR ABS(EXTRACT(EPOCH FROM (t."sendAt" - s."sendAt"))) < ${SAME_DAY_SEC})
    )`);
}
