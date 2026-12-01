/** Общее для досборов по Янгу и Клоско: метка источника из текста и добавка к «Подробнее». */
const MARK = /\[Янг-Клоско, гл\. (\d+)\]/g;

/** `[Янг-Клоско, гл. 1, 17]` по главам, названным в добавленных пунктах. */
export function kloskoSources(extra: string[]): string {
  const chapters = new Set<number>();
  for (const s of extra) for (const m of s.matchAll(MARK)) chapters.add(+m[1]);
  return `[Янг-Клоско, гл. ${[...chapters].sort((a, b) => a - b).join(', ')}]`;
}

/** Дописывает пункты в `more` и главы в `sources`; записи без добавки не трогает. */
export function withKloskoMore<T extends { more?: string[]; sources: string }>(
  item: T,
  extra: string[] | undefined,
): T {
  if (!extra) return item;
  return {
    ...item,
    more: [...(item.more ?? []), ...extra],
    sources: `${item.sources}, ${kloskoSources(extra)}`,
  };
}
