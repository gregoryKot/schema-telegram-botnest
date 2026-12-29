/**
 * Чтение и правки одних данных: вкладка открывается с данными карточки, правки доступны до первого ответа.
 * Ответ, запрошенный до правки или во время неё, устарел — он отбрасывается, и данные читаются заново.
 */
export function editGate() {
  let edits = 0;
  let last: Promise<unknown> = Promise.resolve();
  return {
    edit<T>(work: () => Promise<T>): Promise<T> {
      edits += 1;
      const running = work();
      last = running.catch(() => undefined);
      return running;
    },
    async read<T>(get: () => Promise<T>): Promise<T> {
      for (;;) {
        await last;
        const seen = edits;
        const data = await get();
        if (seen === edits) return data;
      }
    },
  };
}
