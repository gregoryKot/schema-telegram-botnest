import { dateStringParts } from '../../../../shared/src/utils/calendarDate';
import { diaryToday } from '../../../../shared/src/diary/diaryDay';
import { MONTHS_NOMINATIVE } from '../../../../shared/src/utils/dateText';

/** Подпись месяца над днями ленты: «ноябрь» (год — только если он не нынешний); null — разделитель не нужен
 *  (тот же месяц, что у предыдущего дня, или первый день ленты в нынешнем месяце). */
export function monthBreakLabel(dateKey: string, prevKey: string | null, today: string = diaryToday()): string | null {
  const cur = dateStringParts(dateKey);
  if (!cur) return null;
  const month = dateKey.slice(0, 7);
  if (prevKey ? prevKey.slice(0, 7) === month : today.slice(0, 7) === month) return null;
  return cur.year === dateStringParts(today)?.year ? MONTHS_NOMINATIVE[cur.month - 1] : `${MONTHS_NOMINATIVE[cur.month - 1]} ${cur.year}`;
}
