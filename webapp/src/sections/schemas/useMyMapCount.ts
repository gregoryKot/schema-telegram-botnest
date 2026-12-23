import { useCallback } from 'react';
import { api, reportClientError } from '../../api';
import { useAsyncData } from '../../hooks/useAsyncData';

/** Сколько карт режимов прислал терапевт; `version` меняется — перечитать вместе с профилем. */
export function useMyMapCount(version: unknown): number {
  const fetcher = useCallback(() => api.listMyModeMaps().then(list => list.length, (e: unknown) => {
    reportClientError({ message: 'schemas mode-map count load failed', section: 'schemas', error: e });
    throw e;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version: перечитать после изменения
  }), [version]);
  return useAsyncData(fetcher, 0).data;
}
