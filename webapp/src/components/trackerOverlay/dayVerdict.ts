// Что сказать после отметки дня: заголовок и карточка «Готово». Один день — не вывод, высокое низким не зовём.
import { isRated } from '../../../../shared/src/needs/ratingRecord';
import { LOW_RATING, PERSISTENT_LOW_DAYS } from '../../../../shared/src/needs/persistentLow';
import { NEED_NAMES_GEN } from '../../../../shared/src/needs/needNames';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import type { Tr } from '../../../../shared/src/needs/types';

type Ratings = Record<string, number>;
export interface PastDay { date: string; ratings: Ratings }

export type DayVerdict =
  | { kind: 'partial' }
  /** Ничего не проседает; `focus` — самые низкие (пусто, если все равны). */
  | { kind: 'calm'; focus: string[] }
  /** `streak` — сколько календарных дней подряд, считая этот, `focus` держится низко. */
  | { kind: 'low'; focus: string[]; streak: number };

/** Дней подряд низко: сегодняшний плюс прошлые без пропусков (история отдаёт только дни с оценками). */
export function lowStreak(id: string, past: readonly PastDay[], today: string): number {
  let streak = 1;
  for (;;) {
    const date = shiftCalendarDay(today, -streak);
    const day = past.find((d) => d.date === date);
    if (!day || !isRated(day.ratings, id) || day.ratings[id] > LOW_RATING) return streak;
    streak++;
  }
}

export function dayVerdict(ids: string[], ratings: Ratings, past: readonly PastDay[], today: string): DayVerdict {
  if (ids.length === 0 || ids.some((id) => !isRated(ratings, id))) return { kind: 'partial' };
  const min = Math.min(...ids.map((id) => ratings[id]));
  const lowest = ids.filter((id) => ratings[id] === min);
  if (min > LOW_RATING) return { kind: 'calm', focus: lowest.length === ids.length ? [] : lowest };
  const low = ids.filter((id) => ratings[id] <= LOW_RATING).map((id) => ({ id, streak: lowStreak(id, past, today) }));
  // Несколько дней подряд важнее сегодняшнего минимума; среди равных — самые низкие.
  const persistent = low.filter((n) => n.streak >= PERSISTENT_LOW_DAYS);
  const pool = persistent.length ? persistent : low.filter((n) => ratings[n.id] === min);
  const value = Math.min(...pool.map((n) => ratings[n.id]));
  const lowestPool = pool.filter((n) => ratings[n.id] === value);
  const streak = Math.max(...lowestPool.map((n) => n.streak));
  return { kind: 'low', focus: lowestPool.filter((n) => n.streak === streak).map((n) => n.id), streak };
}

const WHICH_DAY: Record<number, string> = {
  2: 'второй день', 3: 'третий день', 4: 'четвёртый день', 5: 'пятый день', 6: 'шестой день',
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** `day` — прошлый день («10 июля») вместо «сегодня». */
export function verdictTitle(v: DayVerdict, count: { filled: number; total: number }, day?: string): string {
  if (v.kind === 'partial') return `Отмечено ${count.filled} из ${count.total}`;
  if (v.kind === 'calm') return day ? `${day} ничего сильно не проседало` : 'Сегодня ничего сильно не проседает';
  const names = v.focus.map((id) => NEED_NAMES_GEN[id] ?? id);
  if (v.streak >= 2) {
    const which = WHICH_DAY[v.streak] ?? 'уже неделю';
    const what = names.length > 2 ? 'Нескольких потребностей' : cap(names.join(' и '));
    return `${what} не хватает ${which}`;
  }
  const when = day ?? 'сегодня';
  if (names.length === count.total) return `${cap(when)} мало всего сразу`;
  if (names.length > 2) return `${cap(when)} не хватает сразу нескольких`;
  return `Меньше всего ${when} ${names.join(' и ')}`;
}

/** Фиолетовая карточка; `invite` — зовём разобрать момент (низко третий день и дольше). */
export function verdictCard(v: DayVerdict, past: boolean, tr: Tr): { title: string; text: string; invite: boolean } {
  const card = (title: string, text: string, invite = false) => ({ title, text, invite });
  if (v.kind === 'partial') return card('Остальное можно дооценить позже', 'Хоть вечером, хоть завтра из истории.');
  if (past) return card('День отмечен', 'Прошлые дни тоже помогают увидеть, что повторяется.');
  if (v.kind === 'calm') return card('День отмечен', 'Если чего-то начнёт не хватать несколько дней подряд, это будет видно здесь.');
  if (v.streak >= PERSISTENT_LOW_DAYS) {
    return card(tr('Что происходит с тобой в такие дни?', 'Что происходит с вами в такие дни?'), 'Когда чего-то долго не хватает, включается одна из частей — режим. Разберём такой момент: четыре вопроса.', true);
  }
  if (v.streak === 2) return card('Два дня — ещё не вывод', 'Завтра станет видно, держится ли это.');
  return card('Один день ещё ничего не значит', 'Завтра станет яснее, повторяется ли.');
}
