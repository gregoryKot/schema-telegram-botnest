// Зазор после ЛИЧНОГО события календаря (тренировка, дорога): слот, который
// начинается раньше чем через PERSONAL_GAP_MIN после конца события, не
// предлагается. После брони клиента (Booking и её событие в iCloud) — без зазора.
// События Google-ленты пометки брони не несут — всегда личные.
import type { Interval } from './caldav-busy';

/** Минуты между концом личного события (вместе со временем в пути) и началом слота — решение владельца. */
export const PERSONAL_GAP_MIN = 15;

/** Личные интервалы удлиняются на зазор в конце; события броней — как есть. */
export function withPersonalGap(busy: Interval[]): Interval[] {
  return busy.map((iv) =>
    iv.booking
      ? iv
      : { ...iv, end: new Date(iv.end.getTime() + PERSONAL_GAP_MIN * 60_000) },
  );
}
