// Похожесть фрагментов текста справочника: Жаккар по шинглам из двух слов, метки источников не считаются.
const LABEL = /\[[^\]]*\]/g;

/** Меньше этого слов — фрагмент слишком короткий, чтобы считать его повтором. */
export const MIN_WORDS = 6;

/** Порог, с которого два предложения одной записи считаются почти-дублем. */
export const NEAR_DUPLICATE = 0.6;

/** Слова текста: нижний регистр, без меток `[Автор, гл. N]`, пунктуации; ё = е. */
export function normalizeWords(text: string): string[] {
  return text
    .replace(LABEL, ' ')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .split(/[^a-zа-я0-9]+/)
    .filter(Boolean);
}

export function isLongEnough(text: string): boolean {
  return normalizeWords(text).length >= MIN_WORDS;
}

function shingles(text: string): Set<string> {
  const words = normalizeWords(text);
  const out = new Set<string>();
  if (words.length === 1) out.add(words[0]);
  for (let i = 0; i + 2 <= words.length; i++)
    out.add(`${words[i]} ${words[i + 1]}`);
  return out;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const s of a) if (b.has(s)) common++;
  return common / (a.size + b.size - common);
}

/** 1 — тексты совпадают, 0 — общего нет. */
export function textSimilarity(a: string, b: string): number {
  return jaccard(shingles(a), shingles(b));
}

/** Предложения текста без меток источников; короткие отброшены. */
export function sentencesOf(text: string): string[] {
  return text
    .replace(LABEL, '')
    .replace(/\s+([.!?])/g, '$1')
    .split(/(?<=[.!?])\s+/)
    .filter(isLongEnough);
}

/** Пары индексов фрагментов с похожестью не ниже `threshold`. */
export function similarPairs(
  items: string[],
  threshold = NEAR_DUPLICATE,
): [number, number][] {
  const sets = items.map(shingles);
  const out: [number, number][] = [];
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++)
      if (jaccard(sets[i], sets[j]) >= threshold) out.push([i, j]);
  return out;
}
