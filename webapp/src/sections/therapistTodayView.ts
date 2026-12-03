// Что экран «Сегодня» показывает из счётчиков и сессий: нули не пишутся, главная кнопка ведёт к ближайшей встрече.
import type { TherapyClientSummary } from '../api';
import { momentTime } from '../../../shared/src/utils/momentDate';
import { pluralRu } from '../../../shared/src/utils/pluralRu';
import { sessionTime, type TodayCounts } from './therapistTodayModel';

export interface CountItem {
  key: 'sessions' | 'active' | 'attention';
  /** Подпись перед числом («Отметились сегодня:»); у такой строки «сегодня» в конце не дописывается. */
  lead?: string;
  num: number;
  /** Подпись целиком; на телефоне её заменяет `short`, а у не-`warn` «сегодня» прячется. */
  text: string;
  short?: string;
  warn?: boolean;
}

/** Нулевые «сессии» и «внимание» не выводятся; «Отметились сегодня: A из N» — только когда есть клиенты в приложении. */
export function countItems(c: TodayCounts): CountItem[] {
  const items: CountItem[] = [];
  if (c.sessions > 0) items.push({ key: 'sessions', num: c.sessions, text: pluralRu(c.sessions, 'сессия', 'сессии', 'сессий') });
  if (c.total > 0) items.push({ key: 'active', num: c.active, lead: 'Отметились сегодня:', text: `из ${c.total}` });
  if (c.attention > 0) {
    items.push({ key: 'attention', num: c.attention, text: `${pluralRu(c.attention, 'требует', 'требуют', 'требуют')} внимания`, short: 'внимание', warn: true });
  }
  return items;
}

/** Сессия для главной кнопки: первая, что ещё не прошла (без времени — впереди всех); все прошли — последняя.
 *  `sorted` — sessionsTodaySorted; HH:MM «сейчас» берётся в зоне терапевта, как и время сессий. */
export function focusSession(sorted: TherapyClientSummary[], now: Date): TherapyClientSummary | null {
  const nowTime = momentTime(now.toISOString());
  return sorted.find(c => (sessionTime(c) || '99:99') >= nowTime) ?? sorted.at(-1) ?? null;
}
