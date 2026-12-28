// Чистая логика трекера «один вопрос на экран»: куда идти после ответа и
// «Пропустить». Тестируется отдельно от React.
import { isRated } from '../../../../shared/src/needs/ratingRecord';

type Ratings = Record<string, number>;

/** Задержка перед автопереходом: успеть увидеть выбранный ответ. */
export const AUTO_ADVANCE_MS = 250;

/**
 * Индекс следующей неоценённой потребности после `from`. `wrap` — искать и
 * с начала списка (после ответа: пропущенное ранее всё равно ждёт ответа).
 * Нет такой — null.
 */
export function nextUnrated(ids: string[], ratings: Ratings, from: number, wrap: boolean): number | null {
  for (let i = from + 1; i < ids.length; i++) if (!isRated(ratings, ids[i])) return i;
  if (wrap) for (let i = 0; i <= Math.min(from, ids.length - 1); i++) if (!isRated(ratings, ids[i])) return i;
  return null;
}
