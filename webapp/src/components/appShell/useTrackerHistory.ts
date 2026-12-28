import { useCallback } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { DayHistory } from '../../types';
import { fillHistoryGaps } from './navigation';
import { dateStringMs } from '../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../shared/src/utils/format';

const NO_DAYS: DayHistory[] = [];
const TRACKER_DAYS = 365; // потолок сверяет history-query.dto.spec
/** Окно истории: 30 дней, шире — ради старого дня из «Записей». */
export const historyWindow = (date?: string): number =>
  Math.min(TRACKER_DAYS, Math.max(30, date ? Math.round((dateStringMs(todayStr()) - dateStringMs(date)) / 86_400_000) + 1 : 0));

// История для вкладки «История»: грузится, когда вкладку открыли. Сбой ≠ пусто: отказ ставит
// `historyFailed` и уходит отчётом (№14), а не рисует пустую историю.
export function useTrackerHistory(trackerTab: string, historyDays: number) {
  const fetcher = useCallback(async () => {
    if (trackerTab !== 'history') return idle<DayHistory[]>();
    try {
      return fillHistoryGaps(await api.history(historyDays));
    } catch (e) {
      reportClientError({ message: 'tracker history load failed', section: 'tracker.history', error: e });
      throw e;
    }
  }, [trackerTab, historyDays]);
  // resetKey: каждое открытие вкладки начинается со скелетона и без прошлого сбоя.
  const { data, failed, setData } = useAsyncData<DayHistory[] | null>(fetcher, null, trackerTab);

  return {
    history: data ?? NO_DAYS,
    historyLoading: trackerTab === 'history' && data === null && !failed,
    historyFailed: failed && data === null,
    onHistoryRefreshed: setData as (h: DayHistory[]) => void,
  };
}
