import type { SessionOption } from '../../api';
import type { Currency } from '../../../../shared/src/booking/priceRegion';

/** Для кого цена: страна посетителя определяется по его часовому поясу. */
export const CURRENCY_AUDIENCE: Record<Currency, string> = {
  RUB: 'Россия, СНГ, Грузия, Украина, онлайн-оплата',
  ILS: 'Израиль',
  EUR: 'остальная Европа',
  USD: 'остальной мир',
};

/** Ключ черновика поля: формат + валюта. */
export const draftKey = (type: string, currency: Currency) => `${type}:${currency}`;

/** Сумма опции в валюте; в старом ответе сервера есть только рубли. */
export const amountOf = (o: SessionOption, currency: Currency): number | undefined =>
  o.prices?.[currency] ?? (currency === 'RUB' ? o.price : undefined);

/** Сумма для поля ввода. */
export function fieldValue(o: SessionOption, currency: Currency): string {
  const amount = amountOf(o, currency);
  return amount === undefined ? '' : String(amount);
}
