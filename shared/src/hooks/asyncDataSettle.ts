import type { Dispatch, SetStateAction } from 'react';

export interface AsyncData<T> {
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
}

/** Раскладывает исход запроса по состоянию, если ответ ещё нужен (`fresh`). */
export function settle<T>(
  request: Promise<T>,
  fresh: () => boolean,
  setData: (data: T) => void,
  setFailed: (failed: boolean) => void,
): Promise<void> {
  return request.then(
    (d) => {
      if (fresh()) {
        setData(d);
        setFailed(false);
      }
    },
    () => {
      if (fresh()) setFailed(true);
    },
  );
}
