// Стоп мержа (правило №1а): метка `do-not-merge` или фраза «не мержить» в описании PR.
// Такой PR очередь не берёт ни в одиночку, ни в поезд, а статус merge-train/wait у него
// красный (merge-train-park.mjs) — ручной мерж тоже видит стоп. Тест — merge-hold.spec.ts.

export const HOLD_LABEL = 'do-not-merge';
// Фраза в кавычках или коде — цитата правила, а не стоп: «не мержить», "не мержить", `не мержить`.
const HOLD_PHRASE = /(^|[^«"'`\p{L}])не\s+мержить(?![\p{L}»"'`])/iu;

/** PR держит мерж: метка или фраза в описании. */
export function holdsMerge(p) {
  return (p.labels ?? []).some((l) => l.name === HOLD_LABEL) || HOLD_PHRASE.test(p.body ?? '');
}
