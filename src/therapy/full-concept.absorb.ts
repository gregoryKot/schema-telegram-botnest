// Уход проигравшего документа пары внутри транзакции слияния или переноса
// карточки: недостающие главы — в победителя, затем строка удаляется. Если любой
// из двух не читается, победитель не переписывается.
import { Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  decryptRecord,
  encryptRecord,
  unreadableFields,
} from '../utils/crypto';
import { foldChapters, FULL_CONCEPT_SCHEMA } from './full-concept.fold';

const logger = new Logger('FullConcept');

interface Doc {
  id: number;
  data?: unknown;
  updatedAt: Date;
}

function readable(doc: Doc): object | null {
  const dec = decryptRecord({ data: doc.data }, FULL_CONCEPT_SCHEMA);
  return unreadableFields(dec).length ? null : (dec.data as object);
}

/** После вызова ключ пары проигравшего свободен. */
export async function absorbFullConcept(
  tx: Prisma.TransactionClient,
  winner: Doc,
  loser: Doc,
): Promise<void> {
  const kept = readable(winner);
  const spare = readable(loser);
  if (!kept || !spare)
    logger.warn(
      `главы не сведены, документ не читается: fullConcept#${winner.id}, удаляется #${loser.id}`,
    );
  const merged = kept && spare ? foldChapters(kept, spare) : null;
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
