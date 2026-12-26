// Портреты режимов — по требованию: статический импорт положил бы их тексты в чанк экрана.
import { useEffect, useState } from 'react';
import { reportClientError } from '../../../api';
import type { ModeCard } from '../../../../../shared/src/mode/modeCards/types';

export function useModeCards(): Record<string, ModeCard> | undefined {
  const [cards, setCards] = useState<Record<string, ModeCard>>();
  useEffect(() => {
    let alive = true;
    import('../../../../../shared/src/mode/modeCards').then(
      (m) => { if (alive) setCards(m.MODE_CARDS); },
      // Без портретов экран работает: пропадают только предложения «из справочника».
      (error: unknown) => reportClientError({ message: 'mode cards load failed', section: 'therapist.fullConcept', error }),
    );
    return () => { alive = false; };
  }, []);
  return cards;
}
