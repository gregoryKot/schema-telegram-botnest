import { isRecord, readLocalJson } from '../../../../shared/src/utils/localJson';

/** Подписи дорожек карты пары; нет или не строка — «Партнёр А/Б». */
export function readCoupleNames(key: string): { a: string; b: string } {
  const v: Record<string, unknown> = readLocalJson(key, isRecord, {});
  const name = (x: unknown, fallback: string) => (typeof x === 'string' && x) || fallback;
  return { a: name(v.a, 'Партнёр А'), b: name(v.b, 'Партнёр Б') };
}
