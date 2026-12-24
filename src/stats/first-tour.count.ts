import { FIRST_TOUR_MAX_STEP } from '../analytics/first-tour.constants';
import type { PrismaService } from '../prisma/prisma.service';
import { metaBreakdown } from './meta-breakdown';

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
  const count = await metaBreakdown(
    prisma,
    'first_tour',
    since,
    'action',
    'step',
  );
  const steps = Array.from({ length: FIRST_TOUR_MAX_STEP }, (_, i) => i + 1);
  return {
    shown: count('shown'),
    done: count('done'),
    skipByStep: steps.map((step) => count('skip', step)),
  };
}
