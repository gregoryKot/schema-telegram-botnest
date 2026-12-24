import { useState, useCallback } from 'react';
import { api } from '../../api';
import { useReportedData } from '../../hooks/useAsyncData';
import { PaperAlert } from '../../components/paper/PaperAlert';
import type { SessionOption } from '../../api';
import { CURRENCIES, CURRENCY_SYMBOL, type Currency } from '../../../../shared/src/booking/priceRegion';
import { CURRENCY_AUDIENCE, amountOf, draftKey, fieldValue } from './priceFields';
import { card } from './shared';
import { PriceRow } from './PriceRow';
import { useSaveFeedback } from './useSaveFeedback';
import { platformsToUpdate, type ExternalPricePlatform } from './externalPricePlatforms';
import { PriceSyncReminder } from './PriceSyncReminder';

/** Цены сессии: по строке на валюту (₽, ₪, €, $). Вне рублей онлайн-оплаты нет — бронь подтверждается сразу. */
export function PricesManager({ adminKey }: { adminKey: string }) {
  const [draft, setDraft] = useState<Record<string, string>>({}); // только то, что набрали поверх загруженного
  const [sync, setSync] = useState<{ price: string; platforms: ExternalPricePlatform[] } | null>(null);
  const { guard, feedback } = useSaveFeedback();
  const fetcher = useCallback(() => api.adminGetPrices(adminKey), [adminKey]);
  const { data: opts, failed, retry, reload } = useReportedData<SessionOption[]>('admin.prices', fetcher, []);
  const paid = opts.filter((o) => o.type !== 'INTRO_15'); // знакомство бесплатно, не редактируется
  const save = (o: SessionOption, currency: Currency, price: number) => {
    const before = amountOf(o, currency);
    return guard(() => api.adminSetPrice(adminKey, o.type, price, currency).then(() => {
      const platforms = platformsToUpdate(currency, before, price);
      setSync(platforms.length ? { price: `${price.toLocaleString('ru-RU')} ${CURRENCY_SYMBOL[currency]}`, platforms } : null);
      return reload(); // черновик остаётся: равен сохранённому, без мигания старой ценой
    }));
  };
  return (
    <section style={card}>
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: '1.625rem', fontWeight: 400, letterSpacing: '-0.01em', color: 'var(--text)', marginTop: 0, marginBottom: 14 }}>Цены</h2>
      {failed && <PaperAlert title="Цены не загрузились." onRetry={() => void retry()} />}
      {paid.flatMap((o) => CURRENCIES.map((c) => ( // платная сессия — от 1: цены 0 у неё не бывает
        <PriceRow key={draftKey(o.type, c)} label={`${o.label} · ${o.durationMin} мин · ${CURRENCY_AUDIENCE[c]}`}
          value={draft[draftKey(o.type, c)] ?? fieldValue(o, c)} min={1} unit={CURRENCY_SYMBOL[c]}
          onChange={(raw) => setDraft({ ...draft, [draftKey(o.type, c)]: raw })} onSave={(price) => save(o, c, price)} />
      )))}
      {feedback}
      {sync && <PriceSyncReminder price={sync.price} platforms={sync.platforms} onDone={() => setSync(null)} />}
      <p style={{ fontSize: '0.75rem', color: 'var(--text-faint)', marginTop: 10 }}>
        Знакомство всегда бесплатное. Цена применяется к новым записям сразу. Страна посетителя определяется по часовому поясу. Онлайн-оплата есть только в рублях: в остальных валютах запись подтверждается сразу, об оплате вы договариваетесь с человеком сами.
      </p>
    </section>
  );
}
