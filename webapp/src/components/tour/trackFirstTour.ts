import { api } from '../../api';
import type { FirstTourMeta } from '../../../../shared/src/analytics/firstTour';

/** Подсказка первого входа: показали, прошли или пропустили на шаге — событие first_tour. Fire-and-forget. */
export function trackFirstTour(meta: FirstTourMeta): void {
  api.trackEvent('first_tour', { ...meta }); // литералом: сверку событий держит analytics-sync.invariants.spec.ts
}
