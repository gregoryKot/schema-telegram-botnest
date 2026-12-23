import { useState, useCallback } from 'react';
import { api } from '../../api';
import { useReportedData } from '../../hooks/useAsyncData';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { card } from './shared';
import { PriceRow } from './PriceRow';
import { useSaveFeedback } from './useSaveFeedback';

/** Цены подписки: месяц и год. */
export function SubPricesManager({ adminKey }: { adminKey: string }) {
  const [draft, setDraft] = useState<Record<string, string>>({}); // только то, что набрали поверх загруженного
  const { guard, feedback } = useSaveFeedback();
  const fetcher = useCallback(() => api.adminGetSubPrices(adminKey), [adminKey]);
  const { data: opts, failed, retry, reload } = useReportedData<{ period: 'month' | 'year'; price: number }[]>('admin.subPrices', fetcher, []);
  const save = (period: 'month' | 'year', price: number) =>
    guard(() => api.adminSetSubPrice(adminKey, period, price).then(() => { setDraft({}); return reload(); }));
  return (
    <section style={card}>
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: 26, fontWeight: 400, letterSpacing: '-0.01em', color: 'var(--text)', marginTop: 0, marginBottom: 14 }}>Подписка</h2>
      {failed && <PaperAlert title="Цены подписки не загрузились." onRetry={() => void retry()} />}
      {opts.map((o) => (
        <PriceRow key={o.period} label={o.period === 'year' ? 'Год' : 'Месяц'} value={draft[o.period] ?? String(o.price)} min={1}
          onChange={(raw) => setDraft({ ...draft, [o.period]: raw })} onSave={(price) => save(o.period, price)} />
      ))}
      {feedback}
      <p style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 10 }}>Авто-списание раз в период. Требует подключения услуги рекуррентных платежей у Robokassa.</p>
    </section>
  );
}
