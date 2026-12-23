import { useCallback } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { DayHistory } from '../../types';
import { todayStr } from '../../../../shared/src/utils/format';
import { PERSISTENT_LOW_DAYS } from '../../../../shared/src/needs/persistentLow';

const NO_DAYS: DayHistory[] = [];

/**
 * Прошлые дни (без сегодняшнего, от нового к старому) для «низко не первый день» на «Готово».
 * Сбой — пустой список: строка не появится, следующий шаг станет «разобрать», экран не ломается.
 */
export function usePastDays(enabled: boolean): DayHistory[] {
  const fetcher = useCallback(async () => (!enabled ? idle<DayHistory[]>() : api.history(PERSISTENT_LOW_DAYS)
    .then((h) => h.filter((d) => d.date !== todayStr()))
    // без истории — без строки «не первый день», но сбой виден в отчётах
    .catch((e: unknown) => { reportClientError({ message: 'history failed', section: 'usePastDays', error: e }); throw e; })), [enabled]);
  return useAsyncData<DayHistory[]>(fetcher, NO_DAYS).data;
}
