import { useCallback, type SetStateAction } from 'react';
import { api } from '../../api';
import { idle, useReportedData } from '../../hooks/useAsyncData';

type Ratings = Record<string, number>;

/** Оценки прошлого дня для бэкфилла из HistorySheet; без `date` не делает запросов. Сбой — `failed`, а не пустой день. */
export function useBackfillRatings(date: string | undefined) {
  const fetcher = useCallback(() => (date ? api.ratings(date) : idle<Ratings>()), [date]);
  const { data, failed, retry, setData } = useReportedData<Ratings | null>('tracker.backfill', fetcher, null, date);
  const setRatings = useCallback((next: SetStateAction<Ratings>) => {
    setData((prev) => (typeof next === 'function' ? next(prev ?? {}) : next));
  }, [setData]);
  return { ratings: data ?? {}, setRatings, loading: !!date && data === null && !failed, failed, retry };
}
