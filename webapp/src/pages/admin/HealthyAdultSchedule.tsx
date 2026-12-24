import { useEffect, useState } from 'react';
import { api } from '../../api';
import type { ChannelScheduleView } from '../../api';
import { SkeletonLines } from '../../components/Skeleton';
import { DAYS, formatNextPost } from './scheduleFormat';
import { card, btn, btnGhost } from './shared';

const MAX_TIMES = 4;
const tap = { minHeight: 44, minWidth: 44 } as const;

/** Блок «Расписание» админки канала: дни, время МСК, пауза. Сохраняется на сервере. */
export function HealthyAdultSchedule({ adminKey }: { adminKey: string }) {
  const [saved, setSaved] = useState<ChannelScheduleView | null>(null);
  const [days, setDays] = useState<number[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [exact, setExact] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const apply = (v: ChannelScheduleView) => {
    setSaved(v); setDays(v.days); setTimes(v.times); setExact(v.exact);
  };

  useEffect(() => {
    let cancelled = false;
    api.adminGetSchedule(adminKey)
      .then((v) => { if (!cancelled) apply(v); })
      .catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Ошибка загрузки'); });
    return () => { cancelled = true; };
  }, [adminKey]);

  const put = async (body: { paused: boolean; exact: boolean; days: number[]; times: string[] }) => {
    setBusy(true); setError(null);
    try {
      apply(await api.adminPutSchedule(adminKey, body));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить');
    } finally {
      setBusy(false);
    }
  };

  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  const setTime = (i: number, v: string) => setTimes((cur) => cur.map((t, n) => (n === i ? v : t)));

  if (!saved) {
    return (
      <section style={card}>
        <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text)', marginTop: 0 }}>Расписание</h3>
        {error ? <p style={{ color: 'var(--accent-red)', fontSize: '0.8125rem' }}>{error}</p> : <SkeletonLines widths={['60%', '90%', '40%']} />}
      </section>
    );
  }

  return (
    <section style={card}>
      <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text)', marginTop: 0, marginBottom: 12 }}>Расписание</h3>
      <p style={{ color: 'var(--text-sub)', fontSize: '0.8125rem', margin: '0 0 12px' }}>
        {saved.paused || !saved.nextPostAt ? 'Канал на паузе' : `Следующий пост: ${formatNextPost(saved.nextPostAt)}`}
      </p>
      <div style={{ fontSize: '0.8125rem', color: 'var(--text-sub)', marginBottom: 6 }}>Дни</div>
      <div style={{ display: 'flex', gap: 'var(--space-8)', flexWrap: 'wrap', marginBottom: 14 }}>
        {DAYS.map((name, i) => (
          <button key={name} aria-pressed={days.includes(i + 1)} onClick={() => toggleDay(i + 1)}
            style={{ ...(days.includes(i + 1) ? btn : btnGhost), ...tap, padding: '9px 12px' }}>{name}</button>
        ))}
      </div>
      <div style={{ fontSize: '0.8125rem', color: 'var(--text-sub)', marginBottom: 6 }}>Время (МСК)</div>
      {times.map((t, i) => (
        <div key={i} style={{ display: 'flex', gap: 'var(--space-8)', alignItems: 'center', marginBottom: 8 }}>
          <input type="time" aria-label={`Время ${i + 1}`} className="ds-input" style={{ width: 140, minHeight: 44 }}
            value={t} onChange={(e) => setTime(i, e.target.value)} />
          {times.length > 1 && (
            <button aria-label={`Убрать время ${i + 1}`} style={{ ...btnGhost, ...tap }}
              onClick={() => setTimes((cur) => cur.filter((_, n) => n !== i))}>×</button>
          )}
        </div>
      ))}
      {times.length < MAX_TIMES && (
        <button style={{ ...btnGhost, ...tap, marginBottom: 12 }} onClick={() => setTimes((cur) => [...cur, '12:00'])}>Добавить время</button>
      )}
      <label style={{ display: 'flex', gap: 'var(--space-8)', alignItems: 'center', minHeight: 44, fontSize: '0.875rem', color: 'var(--text)' }}>
        <input type="checkbox" checked={exact} onChange={(e) => setExact(e.target.checked)} />
        Ровно в указанное время
      </label>
      <div style={{ display: 'flex', gap: 'var(--space-10)', flexWrap: 'wrap', marginTop: 8 }}>
        <button style={{ ...btn, ...tap }} disabled={busy}
          onClick={() => put({ paused: saved.paused, exact, days, times })}>Сохранить</button>
        <button style={{ ...btnGhost, ...tap }} disabled={busy}
          onClick={() => put({ paused: !saved.paused, exact: saved.exact, days: saved.days, times: saved.times })}>
          {saved.paused ? 'Возобновить' : 'Пауза'}
        </button>
      </div>
      {error && <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.8125rem', margin: '10px 0 0' }}>{error}</p>}
    </section>
  );
}
