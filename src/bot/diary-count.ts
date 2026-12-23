import type { PrismaService } from '../prisma/prisma.service';

// «Записей дневника» в Профиле: считает БД, строки не читаются и не расшифровываются.
// Условие то же, что у списков дневников: только владелец (удаление записи — физическое).
export async function countDiaries(prisma: PrismaService, userId: bigint) {
  const where = { userId };
  const counts = await Promise.all([
    prisma.schemaDiaryEntry.count({ where }),
    prisma.modeDiaryEntry.count({ where }),
    prisma.gratitudeDiaryEntry.count({ where }),
  ]);
  return { count: counts.reduce((sum, n) => sum + n, 0) };
}
