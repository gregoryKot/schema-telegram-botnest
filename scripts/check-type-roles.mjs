#!/usr/bin/env node
// Храповик «роли текста»: font, font-size и font-family в .css и в style .tsx — только
// `font: var(--type-…)` или inherit. Роли — shared/src/theme/type.css.
// Пофайловый храповик; `--update`, `--verbose`. Тест — src/test-support/gates/type-roles.spec.ts.
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { findCssFonts, findInlineFonts, isExcluded } from './type-roles-rules.mjs';

const ROOT = join(import.meta.dirname, '..');
const BASELINE_PATH = join(ROOT, 'scripts', 'type-roles-baseline.json');
const SCAN_DIRS = ['webapp/src', 'shared/src'];

const srcFiles = (dir) =>
  readdirSync(join(ROOT, dir), { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.') && e.name !== 'node_modules')
    .flatMap((e) => (e.isDirectory() ? srcFiles(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
    .filter((f) => f.endsWith('.css') || (f.endsWith('.tsx') && !/\.(test|spec)\.tsx$/.test(f)))
    .filter((f) => !isExcluded(f))
    .sort();

function main() {
  const counts = {};
  const details = {};
  for (const file of SCAN_DIRS.flatMap(srcFiles)) {
    const src = readFileSync(join(ROOT, file), 'utf8');
    const hits = file.endsWith('.css') ? findCssFonts(src, file) : findInlineFonts(src, file);
    if (!hits.length) continue;
    counts[file] = hits.length;
    details[file] = hits.map((h) => `  L${h.line} ${h.what}`);
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (process.argv.includes('--update')) {
    const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(BASELINE_PATH, JSON.stringify(sorted, null, 2) + '\n');
    console.log(`Бейслайн обновлён: ${total} шрифтов мимо ролей в ${Object.keys(counts).length} файлах.`);
    return;
  }
  const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
  if (process.argv.includes('--verbose')) for (const f of Object.keys(details)) console.log(`${f}\n${details[f].join('\n')}`);
  const grown = Object.keys(counts).filter((f) => counts[f] > (baseline[f] ?? 0));
  if (grown.length) {
    console.error('❌ Шрифт мимо ролей текста (font, font-size, font-family не из --type-…):\n');
    for (const f of grown) console.error(`  ${f}: ${counts[f]} (допустимо ${baseline[f] ?? 0})\n${details[f].join('\n')}`);
    console.error(
      '\nВозьми роль из shared/src/theme/type.css: `font: var(--type-page|section|row|text|caption|action)` или inherit.\n' +
        'Снизил счётчик — зафиксируй: node scripts/check-type-roles.mjs --update',
    );
    process.exit(1);
  }
  console.log(`✓ роли текста: ${total} шрифтов мимо ролей (без роста)`);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
