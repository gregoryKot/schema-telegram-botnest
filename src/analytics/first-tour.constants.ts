// Подсказка первого входа на «Сегодня» сайта (правило №8). В ANALYTICS_EVENTS
// попадает через HOME_EVENTS (home-events.constants.ts). Парная константа на
// фронте — shared/src/analytics/firstTour.ts (синхронно).
//
//   first_tour — показали, прошли или пропустили подсказку; meta { action:
//               FIRST_TOUR_ACTIONS, step: 1..FIRST_TOUR_MAX_STEP, auto: boolean }.
//               Строка в /stats — «Подсказка первого входа: …» (src/stats/first-tour.format.ts).
export const FIRST_TOUR_EVENT = 'first_tour';
export const FIRST_TOUR_ACTIONS = ['shown', 'done', 'skip'] as const;
export const FIRST_TOUR_MAX_STEP = 4;
