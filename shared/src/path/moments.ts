// Разобранный момент — одно и то же число на «Моём пути» и на карте: любая запись дневника режимов,
// но одна ситуация в один день (UTC) считается раз, сколько бы записей по ней ни появилось.
/** Слова сводки «Моего пути» и карты (pluralRu). */
export const MOMENT_FORMS = [
  'разобранный момент',
  'разобранных момента',
  'разобранных моментов',
] as const;

export interface MomentEntry {
  createdAt: string | Date;
  situation?: string | null;
}

/** Свежая из записей остаётся. `split` разводит одну ситуацию по признаку (режим на карте). */
export function distinctMoments<T extends MomentEntry>(
  entries: readonly T[],
  split: (entry: T) => string = () => '',
): T[] {
  const seen = new Set<string>();
  return entries.filter((entry, i) => {
    const text = (entry.situation ?? '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
    const day = new Date(entry.createdAt).toISOString().slice(0, 10);
    // Без текста сравнивать нечего — запись идёт отдельным моментом.
    const key = JSON.stringify([day, text || `#${i}`, split(entry)]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
