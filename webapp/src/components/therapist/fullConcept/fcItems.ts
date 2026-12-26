// Списки с собственным id (случаи, цели): запись в ещё не созданный элемент создаёт его.
import { hasValue } from './fcLists';
import type { Binding, Doc } from './fcTypes';

export function idList<T extends { id: string }>(read: (d: Doc) => T[] | undefined, write: (d: Doc, list: T[]) => Doc) {
  const all = (d: Doc) => read(d) ?? [];
  const find = (d: Doc, id: string) => all(d).find((x) => x.id === id);
  const add = (d: Doc, item: T) => (find(d, item.id) ? d : write(d, [...all(d), item]));
  return {
    all,
    add,
    remove: (d: Doc, id: string) => write(d, all(d).filter((x) => x.id !== id)),
    written: (d: Doc, id: string) => Object.entries(find(d, id) ?? {}).some(([name, v]) => name !== 'id' && hasValue(v)),
    field: <F extends Exclude<keyof T & string, 'id'>, V>(id: string, field: F, empty: V): Binding<V> => ({
      value: (d) => (find(d, id)?.[field] as V | undefined) ?? empty,
      set: (d, v) => write(add(d, { id } as T), all(add(d, { id } as T)).map((x) => (x.id === id ? { ...x, [field]: v } : x))),
    }),
  };
}
