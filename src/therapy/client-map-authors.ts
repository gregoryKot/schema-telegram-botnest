import { PrismaService } from '../prisma/prisma.service';
import { CLIENT_LEFT, THERAPIST_REMOVED } from './relation-end-reason';

// Терапевты, чьи карты клиент видит (my-mode-maps): active и ended после отказа
// терапевта от роли (история, #865); после client_left/therapist_removed — нет.
export async function clientMapAuthors(
  prisma: PrismaService,
  clientId: bigint,
): Promise<bigint[]> {
  const rels = await prisma.therapyRelation.findMany({
    where: { clientId, status: { in: ['active', 'ended'] } },
    orderBy: { id: 'desc' },
    select: { therapistId: true, status: true, endReason: true },
  });
  // Решает последняя связь пары (Т3), а не любая старая therapist_resigned.
  const latest = new Map(rels.reverse().map((r) => [String(r.therapistId), r]));
  return [...latest.values()]
    .filter((r) => r.status === 'active' || !CLOSED.has(r.endReason ?? ''))
    .map((r) => r.therapistId);
}

// Завершения, после которых карты бывшего терапевта клиенту не показываются.
const CLOSED = new Set<string>([CLIENT_LEFT, THERAPIST_REMOVED]);

// Карта принадлежит клиенту, и её автор — среди clientMapAuthors.
export async function clientSeesMap(
  prisma: PrismaService,
  clientId: bigint,
  map: { clientId: bigint; therapistId: bigint },
): Promise<boolean> {
  if (map.clientId.toString() !== clientId.toString()) return false;
  const authors = await clientMapAuthors(prisma, clientId);
  return authors.some((t) => t.toString() === map.therapistId.toString());
}
