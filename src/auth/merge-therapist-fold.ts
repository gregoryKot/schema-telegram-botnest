import { Prisma } from '@prisma/client';
import {
  buildConceptSnapshot,
  CONCEPT_HISTORY_MAX,
} from '../therapy/concept-history';

// Слияние аккаунтов терапевта: записи, которые при конфликте ключа раньше молча
// удалялись (аудит 2026-11-29, Т6), переезжают на итоговый аккаунт.
// Вызывается ДО общих DELETE в merge.service.ts / merge-therapist-side.ts:
// проигравшая строка после этого пуста или дублирует уже сохранённое.

// Заявка терапевта: unique по userId, при коллизии побеждал target. Одобренная
// заявка source проигрывала pending у target, и «отклонено» потом снимало роль.
// Теперь побеждает более сильная: одобренная > ожидающая > отклонённая.
const RANK = { approved: 2, pending: 1, rejected: 0 } as const;

export async function reconcileTherapistRequests(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  const [src, tgt] = await Promise.all([
    tx.therapistRequest.findUnique({ where: { userId: sourceId } }),
    tx.therapistRequest.findUnique({ where: { userId: targetId } }),
  ]);
  if (!src || !tgt) return;
  if (RANK[src.status] > RANK[tgt.status])
    await tx.therapistRequest.delete({ where: { userId: targetId } });
}

// Концептуализация одного клиента у обоих аккаунтов: строка source кладётся в
// history строки target снимком (как «версия до»), а не теряется. Значения
// снимка уже зашифрованы — переносятся как есть.
export async function foldConceptConflicts(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<number> {
  let folded = 0;
  for (const [side, other] of [
    ['therapistId', 'clientId'],
    ['clientId', 'therapistId'],
  ] as const) {
    const rows = await tx.clientConceptualization.findMany({
      where: { [side]: sourceId, NOT: { [other]: targetId } },
    });
    for (const row of rows) {
      const mine = await tx.clientConceptualization.findFirst({
        where: { [side]: targetId, [other]: row[other] },
      });
      if (!mine) continue;
      const hist = Array.isArray(mine.history) ? mine.history : [];
      const snapshot = buildConceptSnapshot(row, new Date().toISOString());
      await tx.clientConceptualization.update({
        where: { id: mine.id },
        data: {
          history: [snapshot, ...hist].slice(0, CONCEPT_HISTORY_MAX) as never,
        },
      });
      folded++;
    }
  }
  return folded;
}

// «Путь» одного клиента у обоих аккаунтов: этапы source (с привязанными пунктами
// плана) дописываются в конец пути target; опустевшая строка пути source уйдёт
// общим DELETE merge-therapist-side.ts.
export async function foldPathConflicts(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<number> {
  let folded = 0;
  for (const [side, other] of [
    ['therapistId', 'clientId'],
    ['clientId', 'therapistId'],
  ] as const) {
    const rows = await tx.therapyPath.findMany({
      where: { [side]: sourceId, NOT: { [other]: targetId } },
      select: { id: true, therapistId: true, clientId: true },
    });
    for (const row of rows) {
      const mine = await tx.therapyPath.findFirst({
        where: { [side]: targetId, [other]: row[other] },
        select: { id: true },
      });
      if (!mine) continue;
      const last = await tx.therapyPathPhase.aggregate({
        where: { pathId: mine.id },
        _max: { position: true },
      });
      await tx.therapyPathPhase.updateMany({
        where: { pathId: row.id },
        data: {
          pathId: mine.id,
          position: { increment: (last._max.position ?? -1) + 1 },
        },
      });
      folded++;
    }
  }
  return folded;
}

// Одна точка входа для merge.service.ts: до общих DELETE/UPDATE слияния.
export async function foldTherapistConflicts(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  await reconcileTherapistRequests(tx, sourceId, targetId);
  await foldConceptConflicts(tx, sourceId, targetId);
  await foldPathConflicts(tx, sourceId, targetId);
}
