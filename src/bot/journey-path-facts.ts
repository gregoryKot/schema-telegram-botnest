// Факты шага пути, которых нет в ленте: ответы себе по всем четырём источникам
// (как collectWarmWords на сайте) и сохранённый план на трудный день.
import type { PrismaService } from '../prisma/prisma.service';
import { countMoments } from './journey-moments';
import { ANSWERED, doubledSupportAnswers } from './journey-doubled-answers';

export interface PathCounts {
  selfAnswers: number;
  hardDayPlan: boolean;
  /** Разобранные моменты по всему дневнику режимов, без повторов (shared/path/moments). */
  moments: number;
}

export async function loadPathFacts(
  p: PrismaService,
  userId: bigint,
): Promise<PathCounts> {
  const [plan, moments, doubled, ...counts] = await Promise.all([
    p.userHardDayPlan.count({ where: { userId } }),
    countMoments(p, userId),
    doubledSupportAnswers(p, userId),
    p.userSelfAnswer.count({ where: { userId } }),
    p.modeDiaryEntry.count({ where: { userId, ...ANSWERED } }),
    p.userModeNote.count({ where: { userId, healthyView: { not: '' } } }),
    p.userPhraseCheck.count({
      where: { userId, inWarmWords: true, NOT: { rewrite: null } },
    }),
  ]);
  return {
    selfAnswers: counts.reduce((sum, n) => sum + n, 0) - doubled,
    hardDayPlan: plan > 0,
    moments,
  };
}
