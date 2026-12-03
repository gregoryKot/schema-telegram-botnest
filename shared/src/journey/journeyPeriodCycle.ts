// Кнопка периода в ленте «Моего пути»: один ряд фильтров, период сменяется по кругу.
import { JOURNEY_PERIODS, type JourneyPeriod } from './journeyPeriod';

export const nextPeriod = (p: JourneyPeriod): JourneyPeriod =>
  JOURNEY_PERIODS[
    (JOURNEY_PERIODS.findIndex((x) => x.id === p) + 1) % JOURNEY_PERIODS.length
  ].id;

export const periodLabel = (p: JourneyPeriod): string =>
  JOURNEY_PERIODS.find((x) => x.id === p)?.label ?? '';
