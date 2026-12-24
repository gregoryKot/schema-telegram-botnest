import { useCallback } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { DayHistory } from '../../types';
import { fillHistoryGaps } from './navigation';

const NO_DAYS: DayHistory[] = [];

/**
 * История потребностей для вкладки «История» трекера: грузится, когда вкладку
 * открыли. Сбой ≠ пусто: до 2026-11 промис истории шёл без catch (нашёл
 * no-floating-promises), и отказ сети рисовал пустую историю — читалось как
 * «записи пропали». Теперь отказ ставит `historyFailed`, лист говорит «не
 * загрузилось», а сбой уходит отчётом наверх (правило №14).
 */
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
    /** История, перечитанная листом (после оценки задним числом). */
    onHistoryRefreshed: setData as (h: DayHistory[]) => void,
  };
}
