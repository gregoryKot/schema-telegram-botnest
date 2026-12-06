import { useEffect, useState } from 'react';
import { api, reportClientError } from '../../api';
import type { SessionOption } from '../../api';
import { describeFailure } from '../../../../shared/src/api/describeFailure';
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
  const [option, setOption] = useState<SessionOption | null>(null);
  useEffect(() => {
    api.getBookingOptions()
      .then((o) => setOption(o.find((x) => x.type === 'SESSION_50') ?? null))
      // Сбой не прячем (правило №14): цена остаётся дефолтной, а отчёт уходит наверх.
      .catch((e: unknown) => reportClientError({ message: `landing: цена сессии не загрузилась: ${describeFailure(e)}`, section: 'landing' }));
  }, []);
  return option ? optionPrice(option, currency) : makePrice(DEFAULT_SESSION_PRICE[currency], currency);
}
