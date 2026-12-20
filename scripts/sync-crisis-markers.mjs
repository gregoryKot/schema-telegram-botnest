// Бэкенд не может импортировать shared/ (rootDir=src, образ без shared/), поэтому
// кризисная детекция бота живёт зеркалом: shared/src/utils/{crisisMarkers,crisisPatternBuilder,searchNormalize}.ts
// → src/telegram/crisis-mirror/. Правишь shared — запусти: node scripts/sync-crisis-markers.mjs
// Сверку держит src/telegram/crisis-mirror/crisis-mirror.spec.ts.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const HEADER =
  '// ЗЕРКАЛО shared/src/utils/%NAME%: не править руками — node scripts/sync-crisis-markers.mjs\n/* jscpd:ignore-start */\n';
const FOOTER = '\n/* jscpd:ignore-end */\n';

for (const name of [
  'crisisMarkers.ts',
  'crisisPatternBuilder.ts',
  'searchNormalize.ts',
]) {
  const src = readFileSync(join(root, 'shared/src/utils', name), 'utf8');
  writeFileSync(
    join(root, 'src/telegram/crisis-mirror', name),
    HEADER.replace('%NAME%', name) + src + FOOTER,
  );
}
