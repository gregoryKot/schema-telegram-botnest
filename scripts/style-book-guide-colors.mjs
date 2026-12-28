// Набор цветов листов «Справочника» для docs/STYLE.md: числа читаются из кода, руками не переписываются.
import { readFileSync } from 'fs';
import { join } from 'path';

/** «имя h · L · C; …» из PAPER_HUE и PAPER_SHEET (book.guideColors.source). */
export function guidePalette(root, book) {
  const [hues, sheets] = book.guideColors.source.map((file) => readFileSync(join(root, file), 'utf8'));
  const sheet = new Map([...sheets.matchAll(/^\s+(\w+): \[([\d.]+), ([\d.]+)\],/gm)].map((m) => [m[1], `${m[2]} · ${m[3]}`]));
  const rows = [...hues.matchAll(/^\s+(\w+): (\d+),/gm)].map(([, name, h]) => {
    if (!sheet.has(name)) throw new Error(`Книга стиля: у оттенка ${name} нет строки в PAPER_SHEET`);
    return `${name} ${h} · ${sheet.get(name)}`;
  });
  if (!rows.length) throw new Error('Книга стиля: в PAPER_HUE не прочитан ни один оттенок');
  return rows.join('; ');
}
