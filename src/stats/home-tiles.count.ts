import {
  DIARY_QUICK_TAGS,
  HOME_TILES,
  NEXT_STEP_FROM,
  NEXT_STEP_TO,
} from '../analytics/home-events.constants';
import type { PrismaService } from '../prisma/prisma.service';
import { countFirstTour } from './first-tour.count';
import { metaBreakdown } from './meta-breakdown';

/** Нажатия плиток главной за период, по плиткам. */
export async function countHomeTiles(
  prisma: PrismaService,
  since: Date,
): Promise<Array<{ tile: string; count: number }>> {
  const count = await metaBreakdown(prisma, 'home_tile', since, 'tile');
  return HOME_TILES.map((tile) => ({ tile, count: count(tile) }));
}

/** «Пропустить» на вопросе трекера за период. Событие tracker_skip без meta. */
export function countTrackerSkips(
  prisma: PrismaService,
  since: Date,
): Promise<number> {
  return prisma.analyticsEvent.count({
    where: { name: 'tracker_skip', createdAt: { gte: since } },
  });
}

export interface DiaryQuickCounts {
  /** Сохранений по тегам (и быстрых, и через «Заполнить подробно»). */
  byTag: Array<{ tag: string; count: number }>;
  /** Из них ушедших в старый мастер (meta.detailed = true). */
  detailed: number;
}

/** Сохранения «Дневника одной страницей» за период. */
export async function countDiaryQuickSaves(
  prisma: PrismaService,
  since: Date,
): Promise<DiaryQuickCounts> {
  const count = await metaBreakdown(
    prisma,
    'diary_quick_save',
    since,
    'tag',
    'detailed',
  );
  // Тег вне allow-list'а санитайзер не пропускает: сумма по тегам — все сохранения.
  return {
    byTag: DIARY_QUICK_TAGS.map((tag) => ({ tag, count: count(tag) })),
    detailed: DIARY_QUICK_TAGS.reduce((n, tag) => n + count(tag, true), 0),
  };
}

export interface NextStepCount {
  from: string;
  to: string;
  count: number;
}

/** Переходы «Что дальше» за период, по парам from→to. */
export async function countDoneNextSteps(
  prisma: PrismaService,
  since: Date,
): Promise<NextStepCount[]> {
  const count = await metaBreakdown(
    prisma,
    'done_next_step',
    since,
    'from',
    'to',
  );
  return NEXT_STEP_FROM.flatMap((from) =>
    NEXT_STEP_TO.map((to) => ({ from, to, count: count(from, to) })),
  );
}

/** Все счётчики главной простого клиента для /stats за период. */
export async function countHomeMetrics(prisma: PrismaService, since: Date) {
  const [homeTiles, trackerSkips, diaryQuick, nextSteps, firstTour] =
    await Promise.all([
      countHomeTiles(prisma, since),
      countTrackerSkips(prisma, since),
      countDiaryQuickSaves(prisma, since),
      countDoneNextSteps(prisma, since),
      countFirstTour(prisma, since),
    ]);
  return { homeTiles, trackerSkips, diaryQuick, nextSteps, firstTour };
}
