import { normalizeSearchText } from '../utils/searchNormalize';
import type { HitRange } from './highlight';

const [BEFORE, AFTER] = [30, 90]; // символов до и после совпадения в куске текста

/** Кусок текста вокруг совпадения `[at, end)`: по границам слов, обрезанный край — с «…». */
export function snippetAround(text: string, [at, end]: HitRange): string {
  let from = Math.max(0, at - BEFORE);
  let to = Math.min(text.length, end + AFTER);
  if (from > 0) from = text.indexOf(' ', from) + 1 || from;
  if (to < text.length) to = Math.max(text.lastIndexOf(' ', to), end);
  return `${from > 0 ? '…' : ''}${text.slice(from, to).trim()}${to < text.length ? '…' : ''}`;
}

/** Кусок абзаца вокруг найденного слова (слово — в нормализованном виде). */
export function snippet(paragraph: string, word: string): string {
  const at = normalizeSearchText(paragraph).indexOf(word);
  return snippetAround(paragraph, [at, at + word.length]);
}
