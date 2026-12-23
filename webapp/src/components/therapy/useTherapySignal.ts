import { useCallback, useMemo, useState } from 'react';
import { idle, useReportedData } from '../../hooks/useAsyncData';
import { api } from '../../api';
import type { DayHistory, ModeDiaryEntry } from '../../../../shared/src/types';
import { getTherapistContact } from '../../../../shared/src/utils/therapistContact';
import {
  detectTherapySignal,
  type TherapySignal,
} from '../../../../shared/src/therapy/bridge/therapySignal';
import {
  dismissFor14Days,
  getCrisisSeenAt,
  getDismissedUntil,
} from '../../../../shared/src/therapy/bridge/therapyBridgeState';

interface Loaded {
  history: DayHistory[];
  now: Date;
}

/**
 * Сигнал для карточки моста к терапевту на главной. История за 14 дней грузится
 * по refreshKey; сбой сети — тихо «сигнала нет» (не «данных нет»). Пользователю-
 * терапевту история не запрашивается вовсе. `ready` — ответ (или сбой) уже
 * получен: до него карточка на главной показывает скелетон.
 */
export function useTherapySignal(refreshKey: number | undefined, modeEntries: ModeDiaryEntry[]) {
  const [dismissedUntil, setDismissedUntil] = useState<string | null>(getDismissedUntil);
  const isTherapist = getTherapistContact().isTherapist;

  const fetcher = useCallback(async (): Promise<Loaded> => {
    void refreshKey; // новый ключ — история перечитывается
    return isTherapist ? idle() : { history: await api.history(14), now: new Date() };
  }, [refreshKey, isTherapist]);
  const { data, failed } = useReportedData<Loaded | null>('therapy.signal', fetcher, null);
  const loaded = failed ? null : data;
  // Ответ (данные или сбой) уже есть: до него спокойная карточка мигнула бы и послала ложный показ.
  const settled = data !== null || failed;

  const signal: TherapySignal | null = useMemo(() => {
    if (isTherapist || !loaded) return null;
    return detectTherapySignal({
      history: loaded.history,
      modeEntries,
      crisisSeenAt: getCrisisSeenAt(),
      dismissedUntil,
      now: loaded.now,
    });
  }, [isTherapist, loaded, modeEntries, dismissedUntil]);

  const dismiss = useCallback(() => {
    dismissFor14Days();
    setDismissedUntil(getDismissedUntil());
  }, []);

  return { signal, dismiss, ready: isTherapist || settled };
}
