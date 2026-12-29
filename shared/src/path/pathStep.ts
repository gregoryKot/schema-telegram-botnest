// Шаг пути самостоятельного клиента из реальных данных — один расчёт на все экраны пути.
import type { JourneyData } from '../journey/journeyMeta';
import { dateStringMs } from '../utils/calendarDate';

export const PATH_STEP_NAMES = [
  'Замечаю, чего не хватает',
  'Разбираю трудный момент',
  'Вижу свои части',
  'Отвечаю себе',
  'Дальше самостоятельно',
] as const;
export const PATH_GOAL = 'Цель: свой спокойный взрослый голос';

/** 'done' — план на трудный день сохранён, шаги пройдены. */
export type PathStep = 1 | 2 | 3 | 4 | 5 | 'done';

export interface PathFacts {
  planSaved: boolean;
  /** Дней с отметкой трекера. */
  trackerDays: number;
  /** Разобранных моментов: записи дневника режимов без повторов. */
  cases: number;
  /** Записей с заполненным ответом себе. */
  selfAnswers: number;
  /** День самой первой записи (YYYY-MM-DD); null — записей нет. */
  firstDay: string | null;
  today: string;
  /** Сегодняшняя отметка трекера уже есть. */
  trackedToday?: boolean;
}

const THREE_WEEKS_MS = 21 * 86_400_000;

export function pathStep(f: PathFacts): PathStep {
  if (f.planSaved) return 'done';
  const threeWeeks =
    f.firstDay !== null &&
    dateStringMs(f.today) - dateStringMs(f.firstDay) >= THREE_WEEKS_MS;
  if (f.cases >= 5 && f.selfAnswers >= 3 && threeWeeks) return 5;
  if (f.selfAnswers >= 1) return 4;
  if (f.cases >= 1) return 3;
  if (f.trackerDays >= 3) return 2;
  return 1;
}

/** Факты из «Моего пути» (/api/journey). */
export function pathFacts(src: {
  journey: Pick<JourneyData, 'counts' | 'items'>;
  today: string;
  /** Сегодня отмечено на экране, а сервер мог ещё не получить оценку. */
  todayMarked?: boolean;
}): PathFacts {
  const { journey, today } = src;
  const days = journey.items.map((i) => i.at.slice(0, 10)).sort();
  const counted = journey.items.some(
    (i) => i.type === 'tracker_day' && i.at === today,
  );
  return {
    planSaved: journey.counts.hardDayPlan ?? false,
    trackerDays:
      journey.counts.trackerDays + (src.todayMarked && !counted ? 1 : 0),
    cases: journey.counts.moments ?? journey.counts.cases,
    selfAnswers: journey.counts.selfAnswers ?? 0,
    firstDay: days[0] ?? null,
    today,
    trackedToday: counted || (src.todayMarked ?? false),
  };
}
