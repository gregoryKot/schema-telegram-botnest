// Единственный обход исходников для трипваеров: тип записи из `withFileTypes` (отдельный stat гонится с кэшем
// jest → ENOENT), скрытые записи пропускаются, порядок по имени стабильный.
import { readdirSync } from 'fs';
import { join } from 'path';

/** Тесты и файлы деклараций — не исходники, статические проверки их не смотрят. */
const NON_SOURCE_RE = /\.(spec|test)\.tsx?$|\.d\.ts$/;

export interface CollectSourceFilesOptions {
  /** Расширения, которые попадают в выборку. По умолчанию — только `.ts`. */
  extensions?: string[];
  /**
   * Дополнительный фильтр по абсолютному пути — поверх расширений и
   * отбрасывания тестов/деклараций (напр. только `*.controller.ts`).
   */
  filter?: (path: string) => boolean;
  /** Брать и `*.spec.*`/`*.test.*` — для сверок «у каждого X есть тест». */
  includeTests?: boolean;
}

/**
 * Рекурсивно собирает исходники из `dir`: пропускает скрытые каталоги и файлы,
 * `*.d.ts` и (без `includeTests`) `*.spec.*`, `*.test.*`.
 */
export function collectSourceFiles(
  dir: string,
  options: CollectSourceFilesOptions = {},
): string[] {
  const { extensions = ['.ts'], filter, includeTests = false } = options;
  const skip = includeTests ? /\.d\.ts$/ : NON_SOURCE_RE;
  const out: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  )) {
    // Скрытое — служебное (кэш jest, песочница Stryker, worktree агентов):
    // не наш код и исчезает под ногами прямо во время обхода.
    if (entry.name.startsWith('.')) continue;

    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(path, options));
      continue;
    }
    if (!extensions.some((ext) => path.endsWith(ext))) continue;
    if (skip.test(path)) continue;
    if (filter && !filter(path)) continue;
    out.push(path);
  }

  return out;
}
