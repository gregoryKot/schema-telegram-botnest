// Вкладка и раскрытая группа «Справочника». Странице кабинета (`remember`) они переживают уход в карточку клиента
// (sessionStorage — пока открыта вкладка браузера); панели из карточки — только пока она открыта.
import { useState } from 'react';
import { REFERENCE_TABS, type ReferenceTab } from './guideReferenceModel';

/** «Перед сессией» — плитки частых случаев (GuidePrepTiles), остальные вкладки — разделы справочника. */
export type GuideTab = 'prep' | ReferenceTab;
export const GUIDE_TABS: { id: GuideTab; label: string }[] = [{ id: 'prep', label: 'Перед сессией' }, ...REFERENCE_TABS];

interface Place { tab: GuideTab; openKey: string | null }
export interface GuideView extends Place {
  /** Другая вкладка сворачивает раскрытую группу. */
  pickTab: (tab: GuideTab) => void;
  toggleGroup: (key: string) => void;
}

const KEY = 'guide_view';
function read(): Place | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<Place> | null;
    const tab = GUIDE_TABS.find((t) => t.id === saved?.tab)?.id;
    return tab ? { tab, openKey: typeof saved?.openKey === 'string' ? saved.openKey : null } : null;
  } catch {
    return null; // хранилище закрыто (приватный режим) или в нём не наше
  }
}
function write(place: Place): boolean {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(place));
    return true;
  } catch {
    return false; // не запомнится — экран работает как раньше
  }
}

export function useGuideView(initial: GuideTab, remember = false): GuideView {
  const [place, setPlace] = useState<Place>(() => (remember ? read() : null) ?? { tab: initial, openKey: null });
  const move = (next: Place) => { setPlace(next); if (remember) write(next); };
  return {
    ...place,
    pickTab: (tab) => { if (tab !== place.tab) move({ tab, openKey: null }); },
    toggleGroup: (key) => move({ ...place, openKey: place.openKey === key ? null : key }),
  };
}
