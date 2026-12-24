import { clicksWord, showsWord, ENGINE_NAME, SITES, type EngineRow, type SearchSummary as Summary } from './searchSummaryView';
import { NoData, Section, TrendText } from './SearchParts';
import { bigNum, faint, rowName, serif, table, td, th } from './searchStyles';

const ENGINE_COLOR = { yandex: 'var(--accent)', google: 'var(--c-moss)', bing: 'var(--c-ochre)' };

/** Главный ответ: сколько людей пришло из поиска за неделю, растёт ли и откуда. */
export function SearchHero({ summary }: { summary: Summary }) {
  const { clicks, trend, shares } = summary;
  return (
    <Section title="Из поиска за 7 дней" first>
      {clicks === null ? (
        <p style={{ ...faint, margin: 0 }}>Данных из поиска пока нет, причины — под таблицей ниже.</p>
      ) : (
        <>
          <div style={{ ...serif, fontSize: '2.75rem', lineHeight: 1.05, fontWeight: 600 }}>
            {clicks.toLocaleString('ru-RU')}
            <small style={{ fontSize: '1.125rem', fontWeight: 400, color: 'var(--text-sub)', marginLeft: 8 }}>
              {clicksWord(clicks).replace(/^[\d\s]+/, '')} на сайты
            </small>
          </div>
          {trend && (
            <p style={{ margin: '6px 0 0', fontSize: '0.9375rem', color: 'var(--text)', maxWidth: '62ch' }}>
              <TrendText t={trend} />{trend.base >= 1 && <> — раньше было в среднем {Math.round(trend.base)} в неделю</>}
            </p>
          )}
          {shares.length > 0 && (
            <>
              <div aria-hidden style={{ display: 'flex', height: 10, borderRadius: 4, overflow: 'hidden', margin: '14px 0 8px', background: 'var(--line)' }}>
                {shares.map((s) => <i key={s.id} style={{ display: 'block', width: `${(s.clicks / clicks) * 100}%`, background: ENGINE_COLOR[s.id] }} />)}
              </div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.8125rem', color: 'var(--text-sub)' }}>
                {shares.map((s) => (
                  <span key={s.id}>
                    <span aria-hidden style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, marginRight: 6, background: ENGINE_COLOR[s.id] }} />
                    {s.name} <b className="u-fg">{s.clicks}</b> · {s.pct}%
                  </span>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </Section>
  );
}

/** Таблица «поисковик × сайт»: крупно переходы, мелко показы; пустое — словом. */
export function SearchCompare({ rows, summary, reasons }: { rows: EngineRow[]; summary: Summary; reasons: string[] }) {
  return (
    <Section title="Сравнение поисковиков · 7 дней">
      <table style={table}>
        <thead><tr><th style={{ ...th, textAlign: 'left' }} aria-label="Поисковик" />{SITES.map((s) => <th key={s} style={th}>{s}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td style={{ ...td, ...rowName }}>{ENGINE_NAME[r.id]}</td>
              {r.cells.map((c, i) => (
                <td key={SITES[i]} style={td}>
                  {c.kind === 'none' || c.site.clicks7 === null ? <NoData /> : (
                    <>
                      <span style={bigNum}>{c.site.clicks7.toLocaleString('ru-RU')}</span>
                      <span style={{ ...faint, fontSize: '0.75rem', display: 'block', marginTop: 2 }}>
                        {c.site.shows7 === null ? 'показы не отдаёт' : showsWord(c.site.shows7)}
                      </span>
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td style={{ ...td, ...rowName, borderBottom: 'none', borderTop: '1px solid var(--line-strong)' }}>Всего</td>
            {summary.totals.map((t) => (
              <td key={t.site} style={{ ...td, borderBottom: 'none', borderTop: '1px solid var(--line-strong)' }}>
                {t.clicks === null ? <NoData /> : (
                  <>
                    <span style={bigNum}>{t.clicks.toLocaleString('ru-RU')}</span>
                    {t.trend && <span style={{ fontSize: '0.75rem', display: 'block', marginTop: 2 }}><TrendText t={t.trend} /></span>}
                  </>
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p style={{ ...faint, margin: '10px 0 0' }}>Крупно — переходы из выдачи, мелко — сколько раз сайт показали.</p>
      {reasons.map((t) => <p key={t} style={{ ...faint, margin: '4px 0 0' }}>{t}</p>)}
    </Section>
  );
}
