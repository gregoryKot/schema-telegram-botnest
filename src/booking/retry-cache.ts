/** Кэш промиса без памяти о неудаче (пустое — повтор); `reset()` забывает и успех. */
export function cachedUnlessEmpty<T>(
  load: () => Promise<T>,
  isEmpty: (v: T) => boolean,
): (() => Promise<T>) & { reset: () => void } {
  let cached: Promise<T> | null = null;
  const get = () => {
    if (!cached) {
      const p = load().then((v) => {
        if (isEmpty(v) && cached === p) cached = null;
        return v;
      });
      cached = p;
    }
    return cached;
  };
  return Object.assign(get, { reset: () => (cached = null) });
}
