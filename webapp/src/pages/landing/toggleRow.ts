/** Раскрытые строки таблицы: тап по строке открывает её, повторный — закрывает. */
export function toggleRow(open: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(open);
  if (!next.delete(id)) next.add(id);
  return next;
}
