// Раскрытое во «Всём случае» живёт выше него: возврат от вопроса попадает на то же место.
import { useState } from 'react';

export function useFcCaseState() {
  const [allGaps, setAllGaps] = useState(false);
  /** null — раскрыта первая глава. */
  const [openParts, setOpenParts] = useState<string[] | null>(null);
  return { allGaps, onAllGaps: () => setAllGaps(true), openParts, onOpenParts: setOpenParts };
}
