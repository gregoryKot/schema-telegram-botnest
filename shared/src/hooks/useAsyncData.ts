import { useState, useEffect, useCallback, useRef } from 'react';
import { settle, type AsyncData } from './asyncDataSettle';

/** Ответ, который не придёт: fetcher «пока не грузить» — прежние данные остаются на месте. */
export const idle = <T>(): Promise<T> => new Promise<T>(() => {});

/**
 * Small data-layer hook: runs an async `fetcher` on mount and whenever its identity changes, storing the
 * result in state; `reload` refreshes after a mutation. Replaces the `useEffect(() => { reload(); }, [reload])`
 * pattern that react-compiler's `set-state-in-effect` rule flags; the `alive` flag guards unmount.
 *
 * Caller MUST pass a STABLE `fetcher` (wrap it in `useCallback`): an inline arrow would refetch every render.
 *
 * Optional `resetKey`: when it changes, `data` is reset to `initial` (the loading state) *before* the new
 * fetch resolves (adjust state during render). Omit it to keep the previous data across refetches.
 */
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  initial: T,
  resetKey?: unknown,
): AsyncData<T> {
  const [data, setData] = useState<T>(initial);
  const [failed, setFailed] = useState(false);

  // Reset on key change during render (documented React pattern): no flash of old data.
  const [seenKey, setSeenKey] = useState(resetKey);
  if (resetKey !== seenKey) {
    setSeenKey(resetKey);
    setData(initial);
    setFailed(false);
  }

  // Номер последнего запроса: ответ более раннего не затирает свежий.
  const latest = useRef(0);
  // reload из старого замыкания (сохранили → переключили неделю) берёт новый fetcher.
  const current = useRef(fetcher);

  const reload = useCallback(() => {
    const seq = ++latest.current;
    const fresh = () => seq === latest.current;
    return settle(current.current(), fresh, setData, setFailed);
  }, []);

  const retry = useCallback(() => {
    setFailed(false);
    return reload();
  }, [reload]);

  useEffect(() => {
    current.current = fetcher;
    let alive = true;
    const seq = ++latest.current;
    const fresh = () => alive && seq === latest.current;
    void settle(fetcher(), fresh, setData, setFailed);
    return () => {
      alive = false;
    };
  }, [fetcher]);

  return { data, reload, retry, setData, failed };
}
