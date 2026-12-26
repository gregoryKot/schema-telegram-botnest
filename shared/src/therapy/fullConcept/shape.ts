// Описание формы документа и его разбор: белый список полей и пределы из одного
// места. Чужое поле выбрасывается, превышение предела — отказ (не тихая резка).
export type Shape =
  | { kind: 'text'; max: number }
  | { kind: 'int'; min: number; max: number }
  | { kind: 'list'; item: Shape; max: number }
  | { kind: 'obj'; fields: Record<string, Shape> };

export const text = (max: number): Shape => ({ kind: 'text', max });
export const int = (min: number, max: number): Shape => ({
  kind: 'int',
  min,
  max,
});
export const list = (item: Shape, max: number): Shape => ({
  kind: 'list',
  item,
  max,
});
export const obj = (fields: Record<string, Shape>): Shape => ({
  kind: 'obj',
  fields,
});
/** Объект с одинаковыми значениями по закрытому набору ключей. */
export const byKeys = (keys: readonly string[], item: Shape): Shape =>
  obj(Object.fromEntries(keys.map((k) => [k, item])));

export class ShapeError extends Error {
  readonly path: string;
  constructor(path: string) {
    super(`fullConcept: ${path}`);
    this.path = path;
  }
}

/** Значение по форме; отсутствующее поле объекта не появляется в ответе. */
export function parseShape(
  shape: Shape,
  value: unknown,
  path = 'data',
): unknown {
  if (shape.kind === 'text') {
    if (typeof value !== 'string' || value.length > shape.max)
      throw new ShapeError(path);
    return value;
  }
  if (shape.kind === 'int') {
    const n = value as number;
    if (!Number.isInteger(n) || n < shape.min || n > shape.max)
      throw new ShapeError(path);
    return n;
  }
  if (shape.kind === 'list') {
    if (!Array.isArray(value) || value.length > shape.max)
      throw new ShapeError(path);
    return value.map((v, i) => parseShape(shape.item, v, `${path}.${i}`));
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new ShapeError(path);
  const source = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(shape.fields)) {
    if (
      !Object.prototype.hasOwnProperty.call(source, key) ||
      source[key] === undefined
    )
      continue;
    out[key] = parseShape(field, source[key], `${path}.${key}`);
  }
  return out;
}
