// Слова запроса в тексте по стему или с опечаткой: диапазоны для подсветки (highlight.ts).
import { normalizeSearchText } from '../utils/searchNormalize';
import { parseSearchQuery, stemRu, textTokens } from './searchQuery';
import { typoWord } from './typo';
import type { HitRange } from './highlight';

function commonPrefix(a: string, b: string): number {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
}

export function wordRanges(norm: string, query: string): HitRange[] {
  const parsed = parseSearchQuery(query);
  const terms = parsed.length > 0 ? parsed : textTokens(query);
  const ranges: HitRange[] = [];
  for (const match of norm.matchAll(/[a-zа-я0-9]+/g)) {
    const word = match[0];
    const stem = stemRu(word);
    let length = 0;
    for (const term of terms) {
      if (stem.startsWith(term.stem)) {
        // Беглая гласная («ребёнка» → «ребёнок»): стем не начало слова — слово целиком.
        const shared = word.startsWith(term.stem)
          ? Math.max(term.stem.length, commonPrefix(word, term.word))
          : word.length;
        length = Math.max(length, Math.min(word.length, shared));
      } else if (typoWord(term.word, word)) {
        length = word.length;
      }
    }
    if (length > 0) ranges.push([match.index, match.index + length]);
  }
  return ranges;
}

/** Нормализованные текст и запрос; null — пустой запрос или нормализация сдвинула индексы. */
export function normalized(
  text: string,
  query: string,
): { norm: string; q: string } | null {
  const norm = normalizeSearchText(text);
  const q = normalizeSearchText(query.trim());
  // Нормализация изменила длину — индексы разъехались бы с исходным текстом.
  return q === '' || norm.length !== text.length ? null : { norm, q };
}
