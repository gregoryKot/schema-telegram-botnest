import { statSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Корень приложения — ближайший каталог с package.json: глубина `src/` и
 *  `dist/src/` разная, поэтому `__dirname` + `..` в сборке указывает мимо. */
export function repoRoot(from: string = __dirname): string {
  for (let dir = from; ; dir = dirname(dir)) {
    if (statSync(join(dir, 'package.json'), { throwIfNoEntry: false }))
      return dir;
    if (dirname(dir) === dir)
      throw new Error(`package.json не найден выше ${from}`);
  }
}
