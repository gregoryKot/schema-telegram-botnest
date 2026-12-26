// Свод двух «Полных концептуализаций» одной пары: победитель сохраняет свои
// главы как есть, главы, которых у него нет, берутся из проигравшего.
export const FULL_CONCEPT_SCHEMA = {
  jsonArrays: ['data'],
  model: 'FullConcept',
};

/** Сведённый документ или null — добавить победителю нечего. */
export function foldChapters(winner: object, loser: object): object | null {
  const extra = Object.keys(loser).some((key) => !Object.hasOwn(winner, key));
  return extra ? { ...loser, ...winner } : null;
}
