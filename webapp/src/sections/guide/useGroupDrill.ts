import { useCallback, useRef, useState } from 'react';

/** Раскрытая группа вкладки «Справочника»: ключ группы и закрытие её записи в истории (её ставит GuideGroupView). */
export function useGroupDrill() {
  const [key, setKey] = useState<string | null>(null);
  const back = useRef<(() => void) | null>(null);
  /** Уйти из группы самим (смена вкладки, поиск, таблица): запись истории снимается вместе с видом. */
  const leave = useCallback(() => { back.current?.(); back.current = null; setKey(null); }, []);
  return { key, open: setKey, close: useCallback(() => setKey(null), []), leave, back };
}
export type GroupDrill = ReturnType<typeof useGroupDrill>;
