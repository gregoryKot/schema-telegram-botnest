import { SessionType } from '@prisma/client';
import { isValidTimeZone } from './client-timezone';
import type { PricingService } from './pricing.service';
import type { AnalyticsService } from '../analytics/analytics.service';
import { BOOKING_CURRENCY_CHOSEN_EVENT } from '../analytics/booking-events.constants';
import {
  Currency,
  currencyFromTimeZone,
  resolvePriceCurrency,
} from './price-region';

/** Сколько минут HELD-бронь держит слот в ожидании оплаты. */
export const HOLD_MINUTES = 15;

/**
 * Путь оплаты записи (решение владельца 2026-12-03): предоплаты нет ни в одной
 * валюте — платная бронь подтверждается сразу, об оплате владелец договаривается
 * сам (`manual`). Валюта берётся из пояса посетителя; при поясе без места её
 * может выбрать сам посетитель (Р5, resolvePriceCurrency).
 */
export interface BookingPricePath {
  /** Бесплатное знакомство. */
  isFree: boolean;
  currency: Currency;
  /** Платная сессия: без предоплаты, подтверждена сразу. */
  manual: boolean;
  /** Сумма счёта в `currency`; null у бесплатного знакомства. */
  amount: number | null;
  /** До какого момента HELD держит слот; null — подтверждена сразу. */
  heldUntil: Date | null;
  /** Валюту назначил явный выбор посетителя, а не пояс (Р5). */
  explicit: boolean;
}

export async function resolveBookingPrice(
  pricing: Pick<PricingService, 'getPrice'>,
  dto: { type: SessionType; clientTimeZone?: string; currency?: Currency },
): Promise<BookingPricePath> {
  const isFree = dto.type === SessionType.INTRO_15;
  // Невалидный пояс игнорируется, как при записи в Booking.clientTimeZone.
  const raw = dto.clientTimeZone;
  const tz = raw && isValidTimeZone(raw) ? raw : null;
  // Выбор валюты действует только при поясе без места: при настоящем поясе
  // цена по стране, а не по выбору.
  const currency = resolvePriceCurrency(tz, dto.currency);
  const explicit = currency !== currencyFromTimeZone(tz);
  const manual = !isFree;
  // Сумма фиксируется в брони сейчас, а не по цене на момент оплаты.
  const amount = isFree ? null : await pricing.getPrice(dto.type, currency);
  // HELD больше не создаётся; HOLD_MINUTES нужен старым HELD-броням.
  const heldUntil: Date | null = null;
  return { isFree, currency, manual, amount, heldUntil, explicit };
}

/** Состояние новой брони для лога: «CONFIRMED», «HELD», «CONFIRMED, manual payment USD». */
export function pathLabel(p: BookingPricePath): string {
  if (p.manual) return `CONFIRMED, manual payment ${p.currency}`;
  return p.isFree ? 'CONFIRMED' : 'HELD';
}

/** Бронь с валютой по явному выбору — серверное событие для /stats (Р5).
 * Зовётся после созданной брони; track не бросает. */
export async function trackExplicitCurrency(
  analytics: Pick<AnalyticsService, 'track'> | undefined,
  p: BookingPricePath,
): Promise<void> {
  if (!p.explicit) return;
  await analytics?.track(null, BOOKING_CURRENCY_CHOSEN_EVENT, {
    currency: p.currency,
  });
}
