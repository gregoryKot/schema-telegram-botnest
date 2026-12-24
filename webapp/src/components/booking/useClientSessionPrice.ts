// Цена сессии для листа записи из приложения (R9): живая цена SESSION_50 из
// GET /api/booking/options в той валюте, которую посчитает сервер, — по поясу
// листа и по явному выбору при поясе без места (usePriceCurrency →
// resolvePriceCurrency, тот же расчёт, что у формы на визитке).
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError, type SessionOption } from '../../api';
import { optionPrice, type OptionPrice } from '../../utils/sessionPrice';
import type { Currency } from '../../../../shared/src/booking/priceRegion';
import { usePriceCurrency } from './priceCurrency';

export interface ClientSessionPrice {
  /** undefined — грузится; null — цены нет (сбой или формат не настроен). */
  price: OptionPrice | null | undefined;
  /** Что отправить в теле записи: выбор, только если пояс без места. */
  explicit: Currency | undefined;
}

async function fetchSessionOption(): Promise<SessionOption | null> {
  try {
    return (await api.getBookingOptions()).find((o) => o.type === 'SESSION_50') ?? null;
  } catch (e) {
    // Запись работает и без строки цены (сумму считает сервер), но сбой не прячем (№14).
    reportClientError({ message: 'client booking: цена сессии не загрузилась', section: 'client-booking', error: e });
    return null;
  }
}

export function useClientSessionPrice(tz: string): ClientSessionPrice {
  const { currency, explicit } = usePriceCurrency(tz);
  const { data: option } = useAsyncData<SessionOption | null | undefined>(fetchSessionOption, undefined);
  return { price: option ? optionPrice(option, currency) : option, explicit };
}
