// Факты шага пути, которых нет в ленте: ответы себе по всем четырём источникам
// (как collectWarmWords на сайте) и сохранённый план на трудный день.
import type { PrismaService } from '../prisma/prisma.service';
import { decrypt } from '../utils/crypto';
import { localDate } from '../utils/tz';
import { PUNITIVE_MODE_ID } from '../../shared/src/mode/modePlainWords';
import { userTimezone } from './user-tz';

export interface PathCounts {
  selfAnswers: number;
  hardDayPlan: boolean;
}

const ANSWERED = { NOT: [{ healthyResponse: null }, { healthyResponse: '' }] };

/** Фраза Критику в день, когда ему уже ответили в дневнике, — тот же случай. */
async function doubledCriticAnswers(
  p: PrismaService,
  userId: bigint,
): Promise<number> {
  const said = await p.userSelfAnswer.findMany({
    where: { userId },
    select: { modeId: true, createdAt: true },
  });
  const critic = said.filter((r) => decrypt(r.modeId) === PUNITIVE_MODE_ID);
  if (critic.length === 0) return 0;
  const entries = await p.modeDiaryEntry.findMany({
    where: { userId, ...ANSWERED },
    select: { modeId: true, createdAt: true },
  });
  const tz = await userTimezone(p, userId);
  const days = new Set(
    entries
      .filter((e) => decrypt(e.modeId) === PUNITIVE_MODE_ID)
      .map((e) => localDate(tz, e.createdAt)),
  );
  return critic.filter((r) => days.has(localDate(tz, r.createdAt))).length;
}

export async function loadPathFacts(
  p: PrismaService,
  userId: bigint,
): Promise<PathCounts> {
  const [plan, doubled, ...counts] = await Promise.all([
    p.userHardDayPlan.count({ where: { userId } }),
    doubledCriticAnswers(p, userId),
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
  };
}
