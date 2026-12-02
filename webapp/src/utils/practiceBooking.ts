import { PRACTICE_BOOKING_URL } from '../pages/landing/constants';
import { isPracticeHost } from './domainChrome';

/** Ссылка «Записаться»: на хосте практики — главная с открытой записью, у продукта — полный адрес визитки. */
export function practiceBookingHref(): string {
  return isPracticeHost() ? '/#booking' : PRACTICE_BOOKING_URL;
}
