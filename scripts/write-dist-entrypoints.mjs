// Сборка кладёт код в dist/src (рядом dist/shared), а запускают прежние пути:
// хостинг может держать свою команду `node dist/main`. Пишем реэкспорты.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ENTRYPOINTS = ['main.js', 'cli/rotate-encryption-key.js'];
const dist = resolve(process.argv[2] ?? join(import.meta.dirname, '..', 'dist'));

for (const entry of ENTRYPOINTS) {
  const target = join(dist, 'src', entry);
  if (!existsSync(target)) {
    console.error(`❌ сборка не дала ${target} — точка входа dist/${entry} не создана`);
    process.exit(1);
  }
  const file = join(dist, entry);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `require('./${relative(dirname(file), target)}');\n`);
}
