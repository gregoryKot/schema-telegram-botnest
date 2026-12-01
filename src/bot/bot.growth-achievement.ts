import { PrismaService } from '../prisma/prisma.service';
import { NEED_IDS } from './bot.service';
import { TREND_MIN_RATINGS } from '../utils/trend-threshold';

type RatingRow = { date: string; needId: string; value: number };

const avg = (rows: RatingRow[]) =>
  rows.reduce((s, r) => s + r.value, 0) / rows.length;

// «Рост»: по какой-то потребности среднее последних 7 дней выше предыдущих 7
// на 3 балла и больше. last14 — даты от сегодня назад.
export function growthInWindow(rows: RatingRow[], last14: string[]): boolean {
  const recentDays = new Set(last14.slice(0, 7));
  const olderDays = new Set(last14.slice(7));
  return NEED_IDS.some((needId) => {
    const ofNeed = rows.filter((r) => r.needId === needId);
    const recent = ofNeed.filter((r) => recentDays.has(r.date));
    const older = ofNeed.filter((r) => olderDays.has(r.date));
    return (
      recent.length >= TREND_MIN_RATINGS &&
      older.length >= TREND_MIN_RATINGS &&
      avg(recent) - avg(older) >= 3
    );
  });
}

// Условие по скользящему окну со временем перестаёт выполняться, поэтому
// достижение закрепляется строкой при первом получении и дальше читается из неё.
export async function pinnedAchievement(
  prisma: PrismaService,
  userId: bigint,
  achievementId: string,
  earnedNow: boolean,
): Promise<boolean> {
  const pinned = await prisma.userAchievement.findUnique({
    where: { userId_achievementId: { userId, achievementId } },
    select: { id: true },
  });
  if (pinned) return true;
  if (!earnedNow) return false;
  // skipDuplicates: два одновременных запроса не спотыкаются об уникальный ключ.
  await prisma.userAchievement.createMany({
    data: [{ userId, achievementId }],
    skipDuplicates: true,
  });
  return true;
}
