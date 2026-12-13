import { PrismaService } from '../prisma/prisma.service';

/** Отмеченные клиенты: id и код карточки (Т8: по коду фронт уйдёт с числового ключа). */
export type MarkedClients = { clientIds: string[]; clientCodes: string[] };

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
  const clientIds = rels.map((r) => String(r.clientId));
  return { clientIds, clientCodes: rels.map((r) => r.urlCode) };
}
