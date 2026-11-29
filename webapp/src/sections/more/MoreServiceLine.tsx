import type { Row } from './useMoreRows';
import { groupMoreRows } from './moreGroups';

/** Служебное «Ещё» одной строкой (группа compact): короткие кнопки без подписей, зона нажатия ≥44 — классом cm-service-btn. */
export function MoreServiceLine({ rows }: { rows: Row[] }) {
  return (
    <>
      {groupMoreRows(rows).filter(g => g.compact).map(g => (
        <nav key={g.id} className="cm-service" aria-label={g.title}>
          {g.rows.map(r => (
            <button key={r.id} type="button" className={r.phoneOnly ? 'ds-link cm-service-btn cm-phone-only' : 'ds-link cm-service-btn'} onClick={r.onClick}>
              {r.title}
            </button>
          ))}
        </nav>
      ))}
    </>
  );
}
