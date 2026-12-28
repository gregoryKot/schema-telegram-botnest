// «Ответы себе» по всем четырём источникам (как collectWarmWords на сайте): карта
// и шаг пути считают на сервере, а не по последним 30 записям дневника.
import type { PrismaService } from '../prisma/prisma.service';

export async function countSelfAnswers(
  p: PrismaService,
  userId: bigint,
): Promise<number> {
  const counts = await Promise.all([
    p.userSelfAnswer.count({ where: { userId } }),
    p.modeDiaryEntry.count({
      where: {
        userId,
        NOT: [{ healthyResponse: null }, { healthyResponse: '' }],
      },
    }),
    p.userModeNote.count({ where: { userId, healthyView: { not: '' } } }),
    p.userPhraseCheck.count({
      where: { userId, inWarmWords: true, NOT: { rewrite: null } },
    }),
  ]);
  return counts.reduce((sum, n) => sum + n, 0);
}
