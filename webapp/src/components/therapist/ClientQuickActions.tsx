import type { ClientDetail } from './clientSheetTypes';

// «+ Задание» (залитая главная, единственная кнопка назначения — вкладка «Задания» своей не несёт) и «+ Заметка» (тихая) — шапка карточки на любой ширине.
export function ClientQuickActions({ detail }: { detail: ClientDetail }) {
  const { setShowAssign, setClientTab } = detail;
  return (
    <div className="tk-quick">
      <button className="ds-btn ds-btn--sm" onClick={() => setShowAssign(true)}>+ Задание</button>
      <button className="ds-btn ds-btn--sm ds-btn--secondary" onClick={() => setClientTab('sessions')}>+ Заметка</button>
    </div>
  );
}
