// Разобранные моменты пути: весь дневник режимов без повторов (shared/path/moments).
import { decrypt } from '../utils/crypto';
import type { PrismaService } from '../prisma/prisma.service';
import { distinctMoments } from '../../shared/src/path/moments';

// Для пути хватает пяти; потолок — чтобы не расшифровывать дневник без границы.
const MOMENTS_LIMIT = 500;

export async function countMoments(
  p: PrismaService,
  userId: bigint,
): Promise<number> {
  const entries = await p.modeDiaryEntry.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: MOMENTS_LIMIT,
    select: { createdAt: true, situation: true },
  });
  return distinctMoments(
    entries.map((e) => ({
      createdAt: e.createdAt,
      situation: decrypt(e.situation),
    })),
  ).length;
}
