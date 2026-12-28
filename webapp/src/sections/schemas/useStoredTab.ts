import { useEffect, useState } from 'react';
import { readStoredTab, writeStoredTab } from './patternsTab';

/** Выбранная вкладка «Паттернов»: читается из хранилища и пишется туда при смене. */
export function useStoredTab() {
  const [tab, setTab] = useState(readStoredTab);
  useEffect(() => { writeStoredTab(tab); }, [tab]);
  return [tab, setTab] as const;
}
