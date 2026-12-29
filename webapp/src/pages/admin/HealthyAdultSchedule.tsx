import { useEffect, useState } from 'react';
import { api } from '../../api';
import type { ChannelScheduleView } from '../../api';
import { SkeletonLines } from '../../components/Skeleton';
import { DAYS, formatNextPost } from './scheduleFormat';
import { card } from './shared';

const MAX_TIMES = 4;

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
        <h3 className="adm-h">Расписание</h3>
        {error ? <p style={{ color: 'var(--accent-red)', font: 'var(--type-caption)' }}>{error}</p> : <SkeletonLines widths={['60%', '90%', '40%']} />}
      </section>
    );
  }

  return (
    <section style={card}>
      <h3 className="adm-h">Расписание</h3>
      <p style={{ color: 'var(--text-sub)', font: 'var(--type-caption)', margin: '0 0 12px' }}>
        {saved.paused || !saved.nextPostAt ? 'Канал на паузе' : `Следующий пост: ${formatNextPost(saved.nextPostAt)}`}
      </p>
      <div style={{ font: 'var(--type-caption)', color: 'var(--text-sub)', marginBottom: 6 }}>Дни</div>
      <div className="u-wrap8 u-mb16">
        {DAYS.map((name, i) => (
          <button key={name} aria-pressed={days.includes(i + 1)} onClick={() => toggleDay(i + 1)}
            className={days.includes(i + 1) ? 'ds-chip ds-chip--toggle is-on' : 'ds-chip ds-chip--toggle'}>{name}</button>
        ))}
      </div>
      <div style={{ font: 'var(--type-caption)', color: 'var(--text-sub)', marginBottom: 6 }}>Время (МСК)</div>
      {times.map((t, i) => (
        <div key={i} style={{ display: 'flex', gap: 'var(--space-8)', alignItems: 'center', marginBottom: 8 }}>
          <input type="time" aria-label={`Время ${i + 1}`} className="ds-input ds-input--sm"
            value={t} onChange={(e) => setTime(i, e.target.value)} />
          {times.length > 1 && (
            <button aria-label={`Убрать время ${i + 1}`} className="ds-btn ds-btn--icon"
              onClick={() => setTimes((cur) => cur.filter((_, n) => n !== i))}>✕</button>
          )}
        </div>
      ))}
      {times.length < MAX_TIMES && (
        <button className="ds-btn ds-btn--secondary u-mb12" onClick={() => setTimes((cur) => [...cur, '12:00'])}>Добавить время</button>
      )}
      <label className="adm-switch">
        <button type="button" role="switch" aria-labelledby="adm-exact" aria-checked={exact} className="ds-switch" onClick={() => setExact(!exact)}><span className="ds-switch-knob" /></button>
        <span id="adm-exact">Ровно в указанное время</span>
      </label>
      <div style={{ display: 'flex', gap: 'var(--space-10)', flexWrap: 'wrap', marginTop: 8 }}>
        <button className="ds-btn ds-btn--secondary" disabled={busy}
          onClick={() => put({ paused: saved.paused, exact, days, times })}>Сохранить</button>
        <button className="ds-btn ds-btn--secondary" disabled={busy}
          onClick={() => put({ paused: !saved.paused, exact: saved.exact, days: saved.days, times: saved.times })}>
          {saved.paused ? 'Возобновить' : 'Пауза'}
        </button>
      </div>
      {error && <p role="alert" style={{ color: 'var(--accent-red)', font: 'var(--type-caption)', margin: '10px 0 0' }}>{error}</p>}
    </section>
  );
}
