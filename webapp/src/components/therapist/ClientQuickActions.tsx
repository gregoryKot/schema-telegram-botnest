import type { ClientDetail } from './clientSheetTypes';

// «+ Задание» (залитая главная) и «+ Заметка» (тихая) — строка действий шапки карточки на любой ширине (#1840, П3).
export function ClientQuickActions({ detail }: { detail: ClientDetail }) {
  const { setShowAssign, setClientTab } = detail;
  return (
    <div className="tk-quick">
      <button className="ds-btn ds-btn--sm" onClick={() => setShowAssign(true)}>+ Задание</button>
      <button className="ds-btn ds-btn--sm ds-btn--secondary" onClick={() => setClientTab('sessions')}>+ Заметка</button>
    </div>
  );
}
