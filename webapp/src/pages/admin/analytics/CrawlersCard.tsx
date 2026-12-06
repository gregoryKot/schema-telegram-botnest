import type { CSSProperties } from 'react';
import { card, eyebrow } from '../shared';
import { analyticsApi } from './analyticsApi';
import { crawlersView, filesWord, pagesWord } from './crawlersView';
import { useAdminData } from './useAdminData';
import { Bar, CardsSkeleton, EmptyNote, ErrorRetry, Tile } from './ui';

const note: CSSProperties = { fontSize: 14, color: 'var(--text-sub)', margin: '12px 0', lineHeight: 1.5, maxWidth: '65ch' };
const list: CSSProperties = { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 };
const nameStyle: CSSProperties = { fontFamily: 'var(--serif)', fontSize: 17, fontWeight: 600, color: 'var(--text)' };

/** Роботы нейросетей и поисковиков за неделю: сколько страниц прочитали и что ещё догрузили. */
export function CrawlersCard({ adminKey }: { adminKey: string }) {
  const { data, error, loading, retry } = useAdminData(() => analyticsApi.crawlers(adminKey), [adminKey]);
  if (error) return <ErrorRetry message={error} onRetry={retry} />;
  if (loading || !data) return <CardsSkeleton count={1} height={240} />;
  const v = crawlersView(data);
  return (
    <section style={card} aria-label="Роботы">
      <p style={eyebrow}>Роботы нейросетей и поисковиков · {data.days} дней</p>
      {v.rows.length === 0 ? (
        <EmptyNote>За {data.days} дней ни один робот не заходил. Счёт пишется раз в час.</EmptyNote>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
            <Tile value={v.pages.toLocaleString('ru-RU')} label="страниц прочитали" />
            <Tile value={v.files.toLocaleString('ru-RU')} label="служебных файлов догрузили" />
            <Tile value={String(v.rows.length)} label="роботов заходило" />
          </div>
          <p style={note}>
            Страница — то, что читает человек: главная, статьи, тесты. К каждой робот, как браузер, догружает
            картинки, стили и код и сверяется с robots.txt и картой сайта. Поэтому файлов в разы больше — это норма.
          </p>
          <ul style={list}>
            {v.rows.map((r) => (
              <li key={r.bot}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
                  <span><span style={nameStyle}>{r.name}</span>{r.role && <span className="u-sub13"> · {r.role}</span>}</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap' }}>{pagesWord(r.pages)}</span>
                </div>
                <div style={{ margin: '6px 0 4px' }}><Bar pct={r.pct} muted={r.pages === 0} /></div>
                <div className="u-sub13">{r.read || 'только файлы'}{r.files > 0 && ` · ещё ${filesWord(r.files)}`}</div>
                {r.problems && (
                  <div style={{ fontSize: 13, marginTop: 2, color: r.alarm ? 'var(--accent-red)' : 'var(--text-sub)' }}>{r.problems}</div>
                )}
              </li>
            ))}
          </ul>
          <p style={{ ...note, marginBottom: 0, fontSize: 13 }}>Робот узнаётся по подписи в запросе, её можно подделать. Счёт пишется раз в час.</p>
        </>
      )}
    </section>
  );
}
