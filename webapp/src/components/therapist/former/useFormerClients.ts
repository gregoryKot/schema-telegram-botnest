import { useCallback, useEffect, useState } from 'react';
import { api } from '../../../api';
import type { FormerClient } from '../../../../../shared/src/apiTypes';

export type FormerList = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; clients: FormerClient[] };

/** Бывшие клиенты терапевта: loading → ready | failed; retry перезагружает. */
export function useFormerClients(): { list: FormerList; retry: () => void } {
  const [list, setList] = useState<FormerList>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => api.listFormerClients()).then(
      (r) => { if (alive) setList({ state: 'ready', clients: r.clients }); },
      () => { if (alive) setList({ state: 'failed' }); },
    );
    return () => { alive = false; };
  }, [attempt]);
  const retry = useCallback(() => { setList({ state: 'loading' }); setAttempt((n) => n + 1); }, []);
  return { list, retry };
}
