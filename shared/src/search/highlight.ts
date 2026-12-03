import { normalized, wordRanges } from './wordRanges';

/**
 * Что в строке выдачи совпало с запросом: полуинтервалы в исходном тексте, по возрастанию и без
 * пересечений. Запрос целиком — первое вхождение (лучше в начале слова); иначе по словам: начало
 * слова по стему (падеж не важен) или слово с опечаткой целиком.
 */
export type HitRange = [number, number];

const isLetter = (ch: string | undefined) =>
  ch !== undefined && /[a-zа-я0-9]/.test(ch);

function phraseRange(text: string, q: string): HitRange | null {
  let first = -1;
  for (let at = text.indexOf(q); at !== -1; at = text.indexOf(q, at + 1)) {
    if (!isLetter(text[at - 1])) return [at, at + q.length];
    if (first === -1) first = at;
  }
  return first === -1 ? null : [first, first + q.length];
}

export function highlightRanges(text: string, query: string): HitRange[] {
  const n = normalized(text, query);
  if (!n) return [];
  const phrase = phraseRange(n.norm, n.q);
  return phrase ? [phrase] : wordRanges(n.norm, query);
}

/**
 * Все совпадения в тексте страницы (лист, статья): `phrase` — каждое вхождение запроса целиком,
 * `words` — слова запроса по стему, как в highlightRanges. Что брать, решает вызывающий по всему тексту сразу.
 */
export function findRanges(
  text: string,
  query: string,
): { phrase: HitRange[]; words: HitRange[] } {
  const n = normalized(text, query);
  if (!n) return { phrase: [], words: [] };
  const phrase: HitRange[] = [];
  for (
    let at = n.norm.indexOf(n.q);
    at !== -1;
    at = n.norm.indexOf(n.q, at + n.q.length)
  ) {
    phrase.push([at, at + n.q.length]);
  }
  return { phrase, words: wordRanges(n.norm, query) };
}
