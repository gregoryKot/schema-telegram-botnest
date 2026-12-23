// Разбор JSON из localStorage с проверкой формы: каст `JSON.parse(...) as T` пропускал
// чужие данные дальше, и экран падал уже на их использовании.
import { readLocal } from './safeLocalStorage';

export type Guard<T> = (value: unknown) => value is T;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Нет строки, битый JSON или чужая форма → fallback. */
export function parseJsonAs<T, F>(
  raw: string | null,
  guard: Guard<T>,
  fallback: F,
): T | F {
  if (raw === null) return fallback;
  try {
    const value: unknown = JSON.parse(raw);
    return guard(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function readLocalJson<T, F>(
  key: string,
  guard: Guard<T>,
  fallback: F,
): T | F {
  return parseJsonAs(readLocal(key), guard, fallback);
}
