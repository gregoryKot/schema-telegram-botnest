import { PrismaService } from '../prisma/prisma.service';

/** Отмеченные клиенты: коды карточек (числовой id наружу не уходит, Т8). */
export type MarkedClients = { clientCodes: string[] };

/** Из id оставляет клиентов с живой связью: бывшие терапевту не раскрываются (Т9). */
export async function currentClientIds(
  prisma: PrismaService,
  therapistId: bigint,
  ids: bigint[],
): Promise<MarkedClients> {
  const rels = ids.length
    ? await prisma.therapyRelation.findMany({
        where: { therapistId, status: 'active', clientId: { in: ids } },
        select: { clientId: true, urlCode: true },
      })
    : [];
  return { clientCodes: rels.map((r) => r.urlCode) };
}
