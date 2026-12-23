import { useState, useEffect, useCallback, useRef, type Dispatch, type SetStateAction } from 'react';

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
): {
  data: T;
  reload: () => Promise<void>;
  /** «Повторить»: снимает failed сразу (пустые данные снова выглядят загрузкой) и перечитывает. */
  retry: () => Promise<void>;
  /** Direct setter for optimistic updates (e.g. remove an item before the
   *  server confirms). Safe to call from event handlers. */
  setData: Dispatch<SetStateAction<T>>;
  /** Последний fetch/reload упал; сбрасывается успешным. Сбой ≠ пусто: без
   *  этого флага каждый потребитель на отказе рисовал initial — «статей нет»,
   *  «правил нет», «добавь первую практику» — вместо «не загрузилось». */
  failed: boolean;
} {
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
    return current.current().then(
      (d) => { if (seq === latest.current) { setData(d); setFailed(false); } },
      () => { if (seq === latest.current) setFailed(true); },
    );
  }, []);

  const retry = useCallback(() => { setFailed(false); return reload(); }, [reload]);

  useEffect(() => {
    current.current = fetcher;
    let alive = true;
    const seq = ++latest.current;
    const fresh = () => alive && seq === latest.current;
    fetcher().then(
      (d) => { if (fresh()) { setData(d); setFailed(false); } },
      () => { if (fresh()) setFailed(true); },
    );
    return () => { alive = false; };
  }, [fetcher]);

  return { data, reload, retry, setData, failed };
}
