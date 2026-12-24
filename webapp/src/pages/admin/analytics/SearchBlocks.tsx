import { Fragment } from 'react';
import { SITES, type IndexRow, type MergedQuery } from './searchSummaryView';
import { Fold, NoData, Plate, Section } from './SearchParts';
import { faint, rowName, table, td, th } from './searchStyles';

const TOP_QUERIES = 5;

function QueryList({ items }: { items: MergedQuery[] }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {items.map((q) => (
        <li key={q.query} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: '0.875rem', color: 'var(--text)' }}>
          <span>{q.query}</span>
          <span style={{ color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>{q.showsText} · <b className="u-fg">{q.clicksText}</b></span>
        </li>
      ))}
    </ul>
  );
}

/** Что ищут: топ запросов главного сайта, слитых по поисковикам; остальное и второй сайт — под свёрткой. */
export function SearchQueries({ main, other }: { main: MergedQuery[]; other: MergedQuery[] }) {
  const rest = main.slice(TOP_QUERIES);
  return (
    <Section title={`Что ищут · ${SITES[0]} · 7 дней`}>
      {main.length === 0 ? <p style={{ ...faint, margin: 0 }}>Запросов за неделю нет.</p> : <QueryList items={main.slice(0, TOP_QUERIES)} />}
      {(rest.length > 0 || other.length > 0) && (
        <Fold label={`Ещё запросы и ${SITES[1]}`}>
          {rest.length > 0 && <QueryList items={rest} />}
          {other.length > 0 && (
            <>
              <p style={{ ...faint, margin: '10px 0 0' }}>{SITES[1]}</p>
              <QueryList items={other} />
            </>
          )}
        </Fold>
      )}
    </Section>
  );
}

/** Видят ли сайты поисковики: страниц в индексе и ошибок обхода; ошибки красным и словами. */
export function SearchIndex({ rows, alerts }: { rows: IndexRow[]; alerts: string[] }) {
  const line = { display: 'block', margin: '0 0 3px', fontSize: '0.875rem' } as const;
  return (
    <Section title="Видят ли сайты поисковики">
      <table style={table}>
        <thead><tr><th style={{ ...th, textAlign: 'left' }} aria-label="Поисковик" /><th style={th}>Страниц в индексе</th><th style={th}>Ошибок обхода</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td style={{ ...td, ...rowName }}>{r.name}</td>
              {r.lines.length === 0 ? <td style={td} colSpan={2}><NoData /></td> : (
                <Fragment>
                  <td style={td}>{r.lines.map((l) => <span key={l.site} style={line}><b>{l.indexed}</b> <span style={faint}>· {l.site.split('.')[0]}</span></span>)}</td>
                  <td style={td}>
                    {r.lines.map((l) => <span key={l.site} style={{ ...line, ...(l.bad ? { color: 'var(--accent-red)', fontWeight: 600 } : { color: 'var(--text-sub)' }) }}>{l.errors}</span>)}
                  </td>
                </Fragment>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {alerts.map((a) => <Plate key={a}>{a}</Plate>)}
    </Section>
  );
}
