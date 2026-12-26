// Где терапевт остановился в «Справочнике»: вкладка и раскрытая группа переживают заход в карточку
// клиента и перезагрузку. Ничего не записано — значит, раздел открыт впервые (GuideStartCard).
import { useState } from 'react';
import { readLocal, writeLocal } from '../../../../shared/src/utils/safeLocalStorage';
import type { ReferenceTab } from './guideReferenceModel';

const KEY = 'guide_reference_place';
interface Place { tab: ReferenceTab; group: string | null }

function read(): Partial<Place> | null {
  try {
    const place: unknown = JSON.parse(readLocal(KEY) ?? 'null');
    return place && typeof place === 'object' ? (place as Partial<Place>) : null;
  } catch { return null; }
}

/** `tabs` — вкладки, где есть что показать: записанной среди них нет — открываются режимы. */
export function useReferencePlace(tabs: Record<ReferenceTab, readonly unknown[]>) {
  const [saved] = useState(read);
  const [place, setPlace] = useState<Place>(() => (saved?.tab && tabs[saved.tab]?.length
    ? { tab: saved.tab, group: saved.group ?? null } : { tab: 'modes', group: null }));
  // Первый заход кончается сменой вкладки: раскрытие группы экран не сдвигает.
  const [fresh, setFresh] = useState(saved === null);
  const keep = (next: Place) => { setPlace(next); writeLocal(KEY, JSON.stringify(next)); };
  return {
    ...place,
    fresh,
    setTab: (tab: ReferenceTab) => { setFresh(false); keep({ tab, group: null }); },
    setGroup: (group: string | null) => keep({ ...place, group }),
  };
}
