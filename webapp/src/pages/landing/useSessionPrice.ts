import { useCallback, useState } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { SessionOption } from '../../api';
import { resolveClientTimeZone } from '../../../../shared/src/booking/clientTimeZone';
import { usePriceCurrency } from '../../components/booking/priceCurrency';
import { DEFAULT_SESSION_PRICE, makePrice, optionPrice, type OptionPrice } from '../../utils/sessionPrice';

/**
 * Живая цена сессии (правится в админке) в валюте посетителя (и выбор валюты, Р5) —
 * лендинг совпадает с формой записи. До ответа API и при его сбое — дефолт валюты.
 */
export function useSessionPrice(): OptionPrice {
  const [tz] = useState(resolveClientTimeZone);
  const { currency } = usePriceCurrency(tz);
  // Сбой не прячем (правило №14): цена остаётся дефолтной, а отчёт уходит наверх.
  const fetcher = useCallback(() => api.getBookingOptions().then(
    (o) => o.find((x) => x.type === 'SESSION_50') ?? null,
    (e: unknown) => { reportClientError({ message: 'landing: цена сессии не загрузилась', section: 'landing', error: e }); throw e; },
  ), []);
  const { data: option } = useAsyncData<SessionOption | null>(fetcher, null);
  return option ? optionPrice(option, currency) : makePrice(DEFAULT_SESSION_PRICE[currency], currency);
}
