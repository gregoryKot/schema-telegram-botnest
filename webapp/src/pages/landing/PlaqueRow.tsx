import { useId, type ReactNode } from 'react';
import { SumText } from './PlaqueSum';

// Строка таблицы визитки: кнопка с aria-expanded, панель скрыта атрибутом hidden (из табуляции выпадает сама).
export function PlaqueRow({ id, label, answer, open, onToggle, children }: {
  id: string; label: string; answer: ReactNode; open: boolean; onToggle: () => void; children: ReactNode;
}) {
  const panelId = `${useId()}-panel`;
  return (
    <div className="pq-row" id={id}>
      <button type="button" className="pq-sum" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
        <SumText label={label} answer={answer} />
        <span className="pq-sign" aria-hidden>{open ? '–' : '+'}</span>
      </button>
      <div id={panelId} className="pq-panel" hidden={!open}>{children}</div>
    </div>
  );
}

export const PqP = ({ children }: { children: ReactNode }) => <p className="pq-p">{children}</p>;

/** Пара «термин – суть» в строке; variant задаёт ширину термина. */
export function PqPair({ id, term, variant, children }: { id?: string; term: ReactNode; variant?: 'num' | 'wide' | 'year'; children: ReactNode }) {
  return (
    <div className="pq-pair" id={id}>
      <span className={`pq-term${variant ? ` pq-term--${variant}` : ''}`}>{term}</span>
      <div className="pq-desc">{children}</div>
    </div>
  );
}
