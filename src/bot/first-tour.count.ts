import { FIRST_TOUR_MAX_STEP } from '../analytics/first-tour.constants';
import type { PrismaService } from '../prisma/prisma.service';

export interface FirstTourCounts {
  shown: number;
  done: number;
  /** Пропуски по шагам: [0] — на шаге 1. */
  skipByStep: number[];
}

/** Подсказка первого входа за период: показы, прохождения и пропуски по шагам. */
export async function countFirstTour(
  prisma: PrismaService,
  since: Date,
): Promise<FirstTourCounts> {
  const base = { name: 'first_tour', createdAt: { gte: since } };
  const byAction = (action: string) =>
    prisma.analyticsEvent.count({
      where: { ...base, meta: { path: ['action'], equals: action } },
    });
  const steps = Array.from({ length: FIRST_TOUR_MAX_STEP }, (_, i) => i + 1);
  const [shown, done, ...skipByStep] = await Promise.all([
    byAction('shown'),
    byAction('done'),
    ...steps.map((step) =>
      prisma.analyticsEvent.count({
        where: {
          ...base,
          AND: [
            { meta: { path: ['action'], equals: 'skip' } },
            { meta: { path: ['step'], equals: step } },
          ],
        },
      }),
    ),
  ]);
  return { shown, done, skipByStep };
}
