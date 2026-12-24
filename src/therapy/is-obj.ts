export type Obj = Record<string, unknown>;

/** Не-null объект. Массивы тоже проходят — различать их должен вызывающий. */
export const isObj = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null;
