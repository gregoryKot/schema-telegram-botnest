import { useCallback } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { DayHistory } from '../../types';
import { todayStr } from '../../../../shared/src/utils/format';

const NO_DAYS: DayHistory[] = [];
/** Неделя и сегодняшний: дальше заголовок всё равно говорит «уже неделю». */
const DAYS = 8;

/**
 * Прошлые дни (без сегодняшнего) для «не хватает третий день» на «Готово»; null — ещё грузятся.
 * Сбой — пустой список: экран честно говорит про один сегодняшний день.
 */
export function usePastDays(enabled: boolean): DayHistory[] | null {
  const fetcher = useCallback(async () => (!enabled ? idle<DayHistory[] | null>() : api.history(DAYS)
    .then((h) => h.filter((d) => d.date !== todayStr()))
    // без истории — без «третий день», но сбой виден в отчётах
    .catch((e: unknown) => { reportClientError({ message: 'history failed', section: 'usePastDays', error: e }); throw e; })), [enabled]);
  const { data, failed } = useAsyncData<DayHistory[] | null>(fetcher, null);
  return !enabled || failed ? NO_DAYS : data;
}
