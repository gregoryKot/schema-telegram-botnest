// Уход проигравшего документа пары внутри транзакции слияния или переноса
// карточки: недостающие главы — в победителя, затем строка удаляется. Если любой
// из двух не читается, победитель не трогается, а проигравший откладывается.
import { Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  decryptRecord,
  encryptRecord,
  unreadableFields,
} from '../utils/crypto';
import { foldChapters, FULL_CONCEPT_SCHEMA } from './full-concept.fold';
import { parkedClientIds } from './full-concept.parked';

const logger = new Logger('FullConcept');

interface Doc {
  id: number;
  data?: unknown;
  updatedAt: Date;
}
type Pair = { therapistId: bigint; clientId: bigint };

function readable(doc: Doc): object | null {
  const dec = decryptRecord({ data: doc.data }, FULL_CONCEPT_SCHEMA);
  return unreadableFields(dec).length ? null : (dec.data as object);
}

async function park(
  tx: Prisma.TransactionClient,
  id: number,
  { therapistId, clientId }: Pair,
): Promise<void> {
  for (const slot of parkedClientIds(clientId)) {
    const taken = await tx.fullConcept.findFirst({
      where: { therapistId, clientId: slot },
    });
    if (taken) continue;
    await tx.fullConcept.update({
      where: { id },
      data: { therapistId, clientId: slot },
    });
    logger.warn(`конфликт пары с нечитаемым документом: #${id} отложен`);
    return;
  }
  // Мест нет — откат всей операции лучше, чем потеря документа.
  throw new Error(`fullConcept#${id}: некуда отложить документ`);
}

/** После вызова ключ пары проигравшего свободен. */
export async function absorbFullConcept(
  tx: Prisma.TransactionClient,
  winner: Doc,
  loser: Doc,
  pair: Pair,
): Promise<void> {
  const kept = readable(winner);
  const spare = readable(loser);
  if (!kept || !spare) return park(tx, loser.id, pair);
  const merged = foldChapters(kept, spare);
  if (merged) {
    const { data } = encryptRecord<{ data: unknown }>(
      { data: merged },
      FULL_CONCEPT_SCHEMA,
    );
    // updatedAt в условии: параллельное сохранение откатит операцию, а не пропадёт.
    await tx.fullConcept.update({
      where: { id: winner.id, updatedAt: winner.updatedAt },
      data: { data: data as string },
    });
  }
  await tx.fullConcept.delete({ where: { id: loser.id } });
}
