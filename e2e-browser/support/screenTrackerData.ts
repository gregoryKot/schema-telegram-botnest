// Отметки трекера для записей реестра экранов (screenRegistryData.ts).
import { todayStr } from '../../shared/src/utils/format';
import { stubNow } from './stubClock';
import { dayBack } from './stubRating';
import type { StubApiHandle } from './stubApi';

/** Сегодня оценены четыре потребности из пяти: финал трекера — одним ответом. */
export const fourToday = (api: StubApiHandle) =>
  api.ratingsByDay.set(todayStr(stubNow()), {
    attachment: 6,
    autonomy: 6,
    expression: 6,
    play: 6,
  });

/** То же и отметка за вчера: в самый первый день праздника нет (AppShell.handleSaved). */
export const fourTodaySecondDay = (api: StubApiHandle) => {
  api.ratingsByDay.set(dayBack(1), { attachment: 6 });
  fourToday(api);
};
