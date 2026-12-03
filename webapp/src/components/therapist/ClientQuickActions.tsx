import type { ClientDetail } from './clientSheetTypes';

// «+ Заметка» (залитая главная) и «+ Задание» (вторичная, единственная кнопка назначения) — шапка карточки на любой ширине.
export function ClientQuickActions({ detail }: { detail: ClientDetail }) {
  const { setShowAssign, setClientTab } = detail;
  return (
    <div className="tk-quick">
      <button className="ds-btn ds-btn--sm" onClick={() => setClientTab('sessions')}>+ Заметка</button>
      <button className="ds-btn ds-btn--sm ds-btn--secondary" onClick={() => setShowAssign(true)}>+ Задание</button>
    </div>
  );
}
