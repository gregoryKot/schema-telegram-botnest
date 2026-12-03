import { sortMeetingDays } from '../../../../shared/src/therapy/meetingDays';

const DAY_DATIVE = ['воскресеньям', 'понедельникам', 'вторникам', 'средам', 'четвергам', 'пятницам', 'субботам'];
const DAY_SHORT = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

/** Дни встреч для подписи: «по субботам» / «по вт и пт» / «по пн, ср и пт»; дней нет — ''. */
export function meetingDaysPhrase(days: readonly number[] | null | undefined): string {
  const sorted = sortMeetingDays(days ?? []);
  if (sorted.length === 0) return '';
  if (sorted.length === 1) return `по ${DAY_DATIVE[sorted[0]]}`;
  const names = sorted.map(d => DAY_SHORT[d]);
  return `по ${names.slice(0, -1).join(', ')} и ${names[names.length - 1]}`;
}
