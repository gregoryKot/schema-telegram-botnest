import { api } from '../../api';
import { FIRST_TOUR_EVENT, type FirstTourMeta } from '../../../../shared/src/analytics/firstTour';

/** Подсказка первого входа: показали, прошли или пропустили на шаге — событие first_tour. Fire-and-forget. */
export function trackFirstTour(meta: FirstTourMeta): void {
  api.trackEvent(FIRST_TOUR_EVENT, { ...meta });
}
