import { useCallback } from 'react';
import { reportClientError } from '../api';
import { useAsyncData } from '../../../shared/src/hooks/useAsyncData';

// Хук живёт в shared/src/hooks (правило №3); здесь — реэкспорт для импортов сайта.
export { useAsyncData, idle } from '../../../shared/src/hooks/useAsyncData';

/** useAsyncData для экранов: отказ не только ставит `failed`, но и уходит отчётом наверх (№14). */
export function useReportedData<T>(what: string, fetcher: () => Promise<T>, initial: T, resetKey?: unknown) {
  const reported = useCallback(() => fetcher().catch((error: unknown) => {
    reportClientError({ message: `${what} load failed`, section: what, error });
    throw error;
  }), [fetcher, what]);
  return useAsyncData<T>(reported, initial, resetKey);
}
