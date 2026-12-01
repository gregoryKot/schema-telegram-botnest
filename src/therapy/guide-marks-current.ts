import { PrismaService } from '../prisma/prisma.service';

/** Из id оставляет клиентов с живой связью: бывшие терапевту не раскрываются (Т9). */
export async function currentClientIds(
  prisma: PrismaService,
  therapistId: bigint,
  ids: bigint[],
): Promise<string[]> {
  if (!ids.length) return [];
  const rels = await prisma.therapyRelation.findMany({
    where: { therapistId, status: 'active', clientId: { in: ids } },
    select: { clientId: true },
  });
  return rels.map((r) => String(r.clientId));
}
