// Списки «выбрал — разобрал каждого»: выбор сохраняет записанное у оставшихся,
// поле элемента пишется по id схемы или режима.
import type { Binding, Doc } from './fcTypes';

export const newId = () => Math.random().toString(36).slice(2, 10);

export const hasValue = (v: unknown) => (typeof v === 'string' ? v.trim() !== '' : Array.isArray(v) && v.length > 0);

export function itemList<T extends object>(
  read: (d: Doc) => T[] | undefined,
  write: (d: Doc, list: T[]) => Doc,
  key: keyof T & string,
  make: (id: string) => T,
) {
  const all = (d: Doc) => read(d) ?? [];
  const find = (d: Doc, id: string) => all(d).find((x) => x[key] === id);
  const ids = (d: Doc) => [...new Set(all(d).flatMap((x) => (x[key] ? [x[key] as string] : [])))];
  return {
    /** Что выбрано; снятое уходит вместе с записанным, новое встаёт в конец. */
    choice: {
      value: ids,
      set: (d: Doc, next: string[]) =>
        write(d, [...all(d).filter((x) => !x[key]), ...next.map((id) => find(d, id) ?? make(id))]),
    } satisfies Binding<string[]>,
    /** За выбором что-то записано — снимать только через подтверждение. */
    written: (d: Doc, id: string) =>
      Object.entries(find(d, id) ?? {}).some(([name, v]) => name !== key && name !== 'id' && hasValue(v)),
    field: <F extends keyof T, V>(id: string, field: F, empty: V): Binding<V> => ({
      value: (d) => (find(d, id)?.[field] as V | undefined) ?? empty,
      set: (d, v) => write(d, all(d).map((x) => (x[key] === id ? { ...x, [field]: v } : x))),
    }),
  };
}
