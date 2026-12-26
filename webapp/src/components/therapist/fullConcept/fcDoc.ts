// Чтение и запись полей документа — без мутаций: каждая запись возвращает новый документ.
import type { FcChapterKey } from '../../../../../shared/src/therapy/fullConcept/types';
import type { Binding, Doc } from './fcTypes';

type Chapter<K extends FcChapterKey> = NonNullable<Doc[K]>;

export function patchChapter<K extends FcChapterKey>(d: Doc, key: K, part: Partial<Chapter<K>>): Doc {
  return { ...d, [key]: { ...d[key], ...part } };
}

/** Простое текстовое поле главы. */
export function chapterText<K extends FcChapterKey>(key: K, field: keyof Chapter<K> & string): Binding<string> {
  return {
    value: (d) => ((d[key] as Record<string, unknown> | undefined)?.[field] as string | undefined) ?? '',
    set: (d, v) => patchChapter(d, key, { [field]: v } as Partial<Chapter<K>>),
  };
}

export function chapterList<K extends FcChapterKey>(key: K, field: keyof Chapter<K> & string): Binding<string[]> {
  return {
    value: (d) => ((d[key] as Record<string, unknown> | undefined)?.[field] as string[] | undefined) ?? [],
    set: (d, v) => patchChapter(d, key, { [field]: v } as Partial<Chapter<K>>),
  };
}

/** Запись из словаря внутри главы (потребности, сферы, стороны Здорового Взрослого). */
export function entry<T extends object>(
  read: (d: Doc) => Partial<Record<string, T>> | undefined,
  write: (d: Doc, map: Partial<Record<string, T>>) => Doc,
  id: string,
) {
  return <F extends keyof T, V extends T[F]>(field: F, empty: V): Binding<V> => ({
    value: (d) => (read(d)?.[id]?.[field] as V | undefined) ?? empty,
    set: (d, v) => write(d, { ...read(d), [id]: { ...read(d)?.[id], [field]: v } as T }),
  });
}
