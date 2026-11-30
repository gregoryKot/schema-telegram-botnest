import type { ClientDetail } from './clientSheetTypes';

// «+ Задание» (одна залитая на экран) и тихая «+ Заметка» — в шапке карточки (макет 3, #1840 П3): справа от имени
// на ноутбуке, под именем на телефоне, над вкладками. Закреплённой панели на телефоне нет (решение 2026-11-02).
export function ClientQuickActions({ detail }: { detail: ClientDetail }) {
  const { setShowAssign, setClientTab } = detail;
  return (
    <div className="tk-quick">
      <button className="ds-btn" onClick={() => setShowAssign(true)}>+ Задание</button>
      <button className="ds-btn ds-btn--secondary" onClick={() => setClientTab('sessions')}>+ Заметка</button>
    </div>
  );
}
