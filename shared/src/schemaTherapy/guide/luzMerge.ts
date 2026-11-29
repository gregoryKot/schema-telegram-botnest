const MARK = /\[Луз, гл\. ([^\]]+)\]/;
const MARK_ALL = /\[Луз, гл\. ([^\]]+)\]/g;

const nums = (s: string): string[] => s.split(',').map((x) => x.trim());

/** Дописывает в источники записи главы Луз из добавленных абзацев, сливая с уже стоящей меткой. */
export function luzMark(sources: string, texts: string[]): string {
  const added = new Set<string>();
  for (const t of texts)
    for (const m of t.matchAll(MARK_ALL))
      nums(m[1]).forEach((n) => added.add(n));
  if (!added.size) return sources;
  const old = MARK.exec(sources);
  if (old) nums(old[1]).forEach((n) => added.add(n));
  const merged = `[Луз, гл. ${[...added].sort((a, b) => Number(a) - Number(b)).join(', ')}]`;
  return old ? sources.replace(MARK, merged) : `${sources}, ${merged}`;
}

/** Склеивает таблицы «id → абзацы». */
export function mergeLuz(
  ...tables: Record<string, string[]>[]
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const t of tables)
    for (const [id, v] of Object.entries(t))
      out[id] = [...(out[id] ?? []), ...v];
  return out;
}
