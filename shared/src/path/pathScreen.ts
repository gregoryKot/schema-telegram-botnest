// Тексты экрана «Мой путь»: что сделано и что нужно для следующего шага.
import { dateStringMs } from '../utils/calendarDate';
import { pluralRu } from '../utils/pluralRu';
import type { PathFacts } from './pathStep';

const WEEK_MS = 7 * 86_400_000;
const FEW_WEEKS = [
  '',
  'одна неделя',
  'две недели',
  'три недели',
  'четыре недели',
];

/** Полных недель с первой записи. */
export function pathWeeks(f: Pick<PathFacts, 'firstDay' | 'today'>): number {
  if (f.firstDay === null) return 0;
  return Math.floor(
    (dateStringMs(f.today) - dateStringMs(f.firstDay)) / WEEK_MS,
  );
}

/** «8 разобранных моментов · 6 ответов себе · три недели»; нулей в строке нет. */
export function pathSummary(f: PathFacts): string {
  const weeks = pathWeeks(f);
  const { cases, selfAnswers } = f;
  return [
    cases > 0 &&
      `${cases} ${pluralRu(cases, 'разобранный момент', 'разобранных момента', 'разобранных моментов')}`,
    selfAnswers > 0 &&
      `${selfAnswers} ${pluralRu(selfAnswers, 'ответ', 'ответа', 'ответов')} себе`,
    weeks > 0 &&
      (FEW_WEEKS[weeks] ??
        `${weeks} ${pluralRu(weeks, 'неделя', 'недели', 'недель')}`),
  ]
    .filter(Boolean)
    .join(' · ');
}

export type PathAction = 'tracker' | 'case' | 'map';

/** Что нужно на текущем шаге (1–4) и куда ведёт его кнопка. */
export function pathNeed(
  step: 1 | 2 | 3 | 4,
  f: PathFacts,
): { hint: string; action: PathAction; button: string } {
  const toCase = { action: 'case', button: 'Разобрать момент' } as const;
  const toMap = { action: 'map', button: 'Открыть карту' } as const;
  if (step === 1) {
    const count = `Нужно отметить трекер в три разных дня. Отмечено дней: ${Math.min(f.trackerDays, 3)} из 3.`;
    // Сегодня уже отмечено — кнопка не зовёт отмечать второй раз.
    return {
      hint: f.trackedToday
        ? `${count} Сегодня отметка есть, следующая — завтра.`
        : count,
      action: 'tracker',
      button: f.trackedToday ? 'Посмотреть сегодня' : 'Отметить трекер',
    };
  }
  if (step === 2)
    return { hint: 'Нужно разобрать один трудный момент.', ...toCase };
  if (step === 3)
    // Кнопка на карте своя у Критика, у детской части её нет — без этого шаг выглядел тупиком.
    return {
      hint: 'Нужно один раз ответить себе с «Моей карты»: «Ответить этой части», у Критика — «Поддержать себя». Нет такой кнопки — может помочь ещё один разбор.',
      ...toMap,
    };
  const next = f.cases >= 5 && f.selfAnswers < 3 ? toMap : toCase;
  return {
    hint: `Дальше — свой план на трудный день. Разборов: ${Math.min(f.cases, 5)} из 5 · ответов себе: ${Math.min(f.selfAnswers, 3)} из 3 · недель с первой записи: ${Math.min(pathWeeks(f), 3)} из 3.`,
    ...next,
  };
}
