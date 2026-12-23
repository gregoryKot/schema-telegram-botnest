import { useCallback } from 'react';
import { reportClientError } from '../../api';
import { useAsyncData } from '../../hooks/useAsyncData';

/**
 * Данные раздела листа: сбой — отдельное состояние, а не «пусто» (иначе вместо статуса открылась
 * бы форма), отчёт уходит наверх (№14) — в нём только статус или тип сбоя (describeFailure).
 * `data === undefined` — грузится; `fetcher` — стабильный.
 */
export function useSectionData<T>(what: string, fetcher: () => Promise<T>) {
  const reported = useCallback(async () => {
    try {
      return await fetcher();
    } catch (e) {
      reportClientError({ message: `${what} load failed`, section: 'settings', error: e });
      throw e;
    }
  }, [what, fetcher]);
  const { data, failed, retry, setData } = useAsyncData<T | undefined>(reported, undefined);
  return { data, setData, load: { failed, retry: useCallback(() => void retry(), [retry]) } };
}
