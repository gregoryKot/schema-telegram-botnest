import type { CSSProperties } from 'react';
import type { SiteStats } from '../../../../../shared/src/analytics/searchEngines';
import { card } from '../shared';
import { analyticsApi } from './analyticsApi';
import { useAdminData } from './useAdminData';
import {
  DASH, SOURCE_CARDS, numText, pairText, probeRows, probeTime, snapshotTime, sourceView,
} from './searchEnginesView';
import { CardsSkeleton, ErrorRetry, Hint, Title } from './ui';

const eyebrow: CSSProperties = {
  fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-sub)', margin: '0 0 12px',
};
const note: CSSProperties = { fontSize: 14, color: 'var(--text-sub)', margin: '4px 0' };

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ padding: '10px 12px', borderRadius: 'var(--r-12)', border: '1px solid var(--line-strong)' }}>
      <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--text)', fontFamily: 'var(--serif)' }}>{value}</div>
      <div className="u-sub13">{label}</div>
    </div>
  );
}

function SiteBlock({ s }: { s: SiteStats }) {
  if (s.missing) return <p style={note}>{s.site} — {s.note ?? 'нет данных'}</p>;
  return (
    <section className="u-mt8">
      <h4 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600, fontFamily: 'var(--serif)', color: 'var(--text)' }}>{s.site}</h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8, marginBottom: 10 }}>
        <Tile value={numText(s.indexed)} label="страниц в индексе" />
        <Tile value={numText(s.crawlErrors)} label="ошибок обхода" />
        <Tile value={pairText(s.shows7, s.clicks7)} label="7 дней: показы / клики" />
        <Tile value={pairText(s.shows28, s.clicks28)} label="28 дней: показы / клики" />
      </div>
      {s.top.length > 0 && (
        <>
          <div className="u-sub13 u-mb4">Запросы за 7 дней: показы / клики</div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>
            {s.top.map((q) => <li key={q.query}>«{q.query}» {q.shows} / {q.clicks}</li>)}
          </ul>
        </>
      )}
    </section>
  );
}

const MARK = { ok: { sign: '✓', color: 'var(--accent-green)' }, fail: { sign: '✕', color: 'var(--accent-red)' }, none: { sign: DASH, color: 'var(--text-sub)' } };

export function SearchEnginesTab({ adminKey }: { adminKey: string }) {
  const { data, error, loading, retry } = useAdminData(() => analyticsApi.searchEngines(adminKey), [adminKey]);
  if (error) return <ErrorRetry message={error} onRetry={retry} />;
  if (loading || !data) return <CardsSkeleton count={4} height={150} />;
  const when = data.snapshot ? `Снимок от ${snapshotTime(data.snapshot.fetchedAt)} (Мск), обновляется раз в сутки.` : `${DASH} снимок появится после ночного обновления.`;
  return (
    <div>
      <Hint>Как сайты видят Яндекс, Google и Bing. {when} Показ — сайт увидели в выдаче, клик — по нему перешли.</Hint>
      {SOURCE_CARDS.map(({ id, label }) => {
        const v = sourceView(data, id);
        return (
          <div key={id} style={card}>
            <p style={eyebrow}>{label}</p>
            {v.kind === 'note' ? <p style={note}>{v.text}</p> : v.sites.map((s) => <SiteBlock key={s.site} s={s} />)}
          </div>
        );
      })}
      <div style={card}>
        <Title>Проверки подключения{data.probesRanAt !== null ? ` · последняя в ${probeTime(data.probesRanAt)}` : ''}</Title>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {probeRows(data).map((r) => (
            <li key={r.id} style={{ fontSize: 14, color: 'var(--text)' }}>
              <span aria-label={r.state === 'ok' ? 'работает' : r.state === 'fail' ? 'сбой' : 'ещё не проверялось'} style={{ color: MARK[r.state].color, fontWeight: 700, marginRight: 8 }}>{MARK[r.state].sign}</span>
              {r.label}{r.detail && <>: <span className="u-sub">{r.detail}</span></>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
