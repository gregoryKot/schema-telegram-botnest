import { parseWeeks } from './pathView';

/** Поле срока, которое можно оставить пустым: пусто — без срока (`weeks: null`); не число в пределах — `valid: false`. */
export function parseOptionalWeeks(value: string): { valid: boolean; weeks: number | null } {
  if (value.trim() === '') return { valid: true, weeks: null };
  const weeks = parseWeeks(value);
  return { valid: weeks != null, weeks };
}
