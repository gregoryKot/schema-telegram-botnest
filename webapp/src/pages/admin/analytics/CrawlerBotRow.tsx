import type { CrawlerRow } from './crawlersView';
import { Bar } from './ui';
import { faint, serif } from './searchStyles';
import { pagesWord } from './crawlersView';

/** Строка робота: имя · роль, страницы, полоса, что читал; красным — отказы и ошибки. */
export function BotRow({ r }: { r: CrawlerRow }) {
  return (
    <li style={{ padding: '9px 0', borderBottom: '1px solid var(--line)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
        <span><span style={{ ...serif, fontSize: '1rem', fontWeight: 600 }}>{r.name}</span>{r.role && <span style={faint}> · {r.role}</span>}</span>
        <b style={{ fontSize: '0.875rem', whiteSpace: 'nowrap', color: 'var(--text)' }}>{pagesWord(r.pages)}</b>
      </div>
      <div style={{ margin: '6px 0 4px' }}><Bar pct={r.pct} muted={r.pages === 0} /></div>
      <div style={faint}>{r.read || 'только файлы'}</div>
      {r.alarmText && <div style={{ fontSize: '0.8125rem', color: 'var(--accent-red)' }}>{r.alarmText}</div>}
    </li>
  );
}
