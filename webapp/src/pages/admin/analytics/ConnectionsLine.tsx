import type { AdminSearchEngines } from '../../../../../shared/src/analytics/searchEngines';
import { connectionsView } from './connectionsView';
import { Plate } from './SearchParts';
import { faint } from './searchStyles';

/** Подключения: сбой — плашкой, остальное — тихой строкой внизу. */
export function ConnectionsLine({ data }: { data: AdminSearchEngines }) {
  const v = connectionsView(data);
  return (
    <section aria-label="Подключения" style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
      {v.fails.map((f) => (
        <Plate key={f.label}><b>{f.label} не отвечает.</b>{f.detail && <span style={faint}> {f.detail}</span>}</Plate>
      ))}
      <p style={{ ...faint, margin: v.fails.length ? '12px 0 0' : 0 }}>
        {v.fails.length === 0 && v.line.startsWith('Подключения') && <b aria-hidden style={{ color: 'var(--accent-green)' }}>✓ </b>}
        {v.line}
      </p>
    </section>
  );
}
