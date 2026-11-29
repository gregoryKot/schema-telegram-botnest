// Подсказка первого входа на «Сегодня» (правило №8): событие first_tour,
// meta { action, step, auto }; имя события пишется литералом в webapp/src/components/tour/trackFirstTour.ts. Парный allow-list — src/analytics/first-tour.constants.ts.

/** shown — подсказка открылась; done — пройдена до конца; skip — закрыта раньше (Пропустить, Esc, «Назад»). */
export type FirstTourAction = 'shown' | 'done' | 'skip';

export interface FirstTourMeta {
  action: FirstTourAction;
  /** Номер шага с 1: на каком шаге открыли, закончили или бросили. */
  step: number;
  /** true — открылась сама при первом входе; false — по «Зачем это?». */
  auto: boolean;
}
