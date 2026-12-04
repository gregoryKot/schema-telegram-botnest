import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { TherapyRelationsService } from './therapy-relations.service';
import { encrypt } from '../utils/crypto';

// Запрос терапевта «пройдите тест на схемы» (YSQ) — задание клиенту
// (`UserTask`, type `ysq_test`, assignedBy = терапевт): видно на обеих
// площадках (блок «От терапевта»), ведёт в тест и закрывается само, когда тест
// сохранён (`YsqService.saveYsqResult`). Сообщение в Telegram — второй канал.
//
// Один источник правды о запросе — открытое задание пары «терапевт → клиент»:
// по нему и дедуп (повтор, пока тест не пройден, — тихий no-op), и признак
// `ysqRequestPending` в карточке; чужого задания второй терапевт не видит,
// снимают запрос удалением задания (assigned-task.ts). DM — дедуп по клиенту.
// «Проверка + вставка» — под advisory-локом пары: второй запрос ждёт коммита
// первого и видит его задание (SSI-ретрай исчерпывался раньше коммита → 409).

/** UserTask.type задания «пройти тест на схемы». */
export const YSQ_TASK_TYPE = 'ysq_test';
const YSQ_TASK_TEXT = 'Пройти тест на схемы';
const NOTIFY_TYPE = 'ysq_requested';
const pair = (therapistId: bigint, clientId: bigint) => ({
  userId: clientId,
  assignedBy: therapistId,
  type: YSQ_TASK_TYPE,
});

/** Открытое задание YSQ этого терапевта этому клиенту — запрос висит. */
export async function isOwnYsqRequestPending(
  prisma: Pick<PrismaService, 'userTask'>,
  therapistId: bigint,
  clientId: bigint,
): Promise<boolean> {
  const open = await prisma.userTask.count({
    where: { ...pair(therapistId, clientId), done: null },
  });
  return open > 0;
}

/** Лок пары «терапевт → клиент» до конца транзакции; `$executeRaw`: `void` драйвер не читает. */
export async function lockYsqRequest(
  tx: Pick<Prisma.TransactionClient, '$executeRaw'>,
  therapistId: bigint,
  clientId: bigint,
): Promise<void> {
  const key = `ysq-request:${therapistId}:${clientId}`;
  await tx.$executeRaw(
    Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`,
  );
}

export interface YsqRequestDeps {
  prisma: PrismaService;
  notifications: NotificationService;
  relations: TherapyRelationsService;
}

export async function requestYsq(
  { prisma, notifications, relations }: YsqRequestDeps,
  therapistId: bigint,
  clientId: bigint,
): Promise<void> {
  await relations.assertHasClient(therapistId, clientId);
  if (clientId < 0n) return; // Офлайн-клиент: аккаунта нет, тест пройти негде
  const text = encrypt(YSQ_TASK_TEXT) ?? YSQ_TASK_TEXT;
  const created = await prisma.$transaction(async (tx) => {
    await lockYsqRequest(tx, therapistId, clientId);
    if (await isOwnYsqRequestPending(tx, therapistId, clientId)) return false;
    await tx.userTask.create({
      data: { ...pair(therapistId, clientId), text },
    });
    return true;
  });
  if (!created) return;
  if (await notifications.hasPending(clientId, NOTIFY_TYPE)) return;
  const therapist = await prisma.user.findUnique({
    where: { id: therapistId },
    select: { firstName: true },
  });
  await notifications.schedule(clientId, NOTIFY_TYPE, new Date(), {
    therapistName: therapist?.firstName ?? null,
  });
}
