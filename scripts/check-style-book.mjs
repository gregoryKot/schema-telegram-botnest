#!/usr/bin/env node
// Храповик «Книги стиля»: значения вне shared/src/theme/style-book.json не растут по паре (категория, файл).
// `--update` только уменьшает, `--verbose [категория]` — список. Тест — src/test-support/gates/style-book.spec.ts.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { CATEGORIES, bookPlaces, isExcluded, isExempt, isGuideZone } from './style-book-scope-rules.mjs';
import { cssHits, tsHits } from './style-book-hits-rules.mjs';
import { definedClasses } from './style-book-color-rules.mjs';
import { helpFor } from './style-book-help-rules.mjs';

const ROOT = join(import.meta.dirname, '..');
const BOOK_PATH = join(ROOT, 'shared', 'src', 'theme', 'style-book.json');
const BASELINE_PATH = join(ROOT, 'scripts', 'style-book-baseline.json');
const SCAN_DIRS = ['webapp/src', 'shared/src'];

const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const listFiles = () =>
  SCAN_DIRS.filter((dir) => existsSync(join(ROOT, dir)))
    .flatMap((dir) => readdirSync(join(ROOT, dir), { recursive: true }).map((f) => `${dir}/${f.replace(/\\/g, '/')}`))
    .filter((f) => /\.(css|tsx?)$/.test(f) && !f.includes('node_modules/'))
    .filter((f) => !f.split('/').some((part) => part.startsWith('.'))) // скрытые каталоги — не исходники
    .sort();

/** { категория: { файл: [попадания] } } по всему дереву, за вычетом исключений Книги. */
function scan(book) {
  const all = listFiles();
  const defined = definedClasses(all.filter((f) => f.endsWith('.css')).map(read));
  const places = bookPlaces(book);
  const found = Object.fromEntries(CATEGORIES.map((c) => [c, {}]));
  for (const file of all.filter((f) => !isExcluded(f))) {
    const theme = file.startsWith('shared/src/theme/');
    const inGuide = isGuideZone(book.guideColors.zones, file);
    const hits = file.endsWith('.css')
      ? cssHits(book, read(file), file, inGuide)
      : tsHits(book, read(file), inGuide, defined);
    for (const h of hits) {
      if (theme && h.category === 'hue') continue; // оттенок сущности задаётся здесь
      if (isExempt(places, file, h.category, h.text)) continue;
      (found[h.category][file] ??= []).push(h);
    }
  }
  return found;
}

const lines = (hits) => hits.map((h) => `    L${h.line} ${h.what.replace(/\s+/g, ' ').slice(0, 160)}`).join('\n');
const total = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);
const countsOf = (found) =>
  Object.fromEntries(
    CATEGORIES.map((c) => [c, Object.fromEntries(Object.entries(found[c]).map(([f, hits]) => [f, hits.length]))]),
  );
const summary = (counts) => CATEGORIES.map((c) => `${c} ${total(counts[c])}`).join(', ');

function main() {
  const book = JSON.parse(readFileSync(BOOK_PATH, 'utf8'));
  const update = process.argv.includes('--update');
  const at = process.argv.indexOf('--verbose');
  const found = scan(book);
  const current = countsOf(found);
  if (at !== -1) {
    const only = process.argv[at + 1];
    for (const c of CATEGORIES.filter((x) => !CATEGORIES.includes(only) || x === only)) {
      for (const [file, hits] of Object.entries(found[c])) console.log(`[${c}] ${file}\n${lines(hits)}`);
    }
  }
  if (!existsSync(BASELINE_PATH) && !update) {
    console.error('Нет бейслайна — создай: node scripts/check-style-book.mjs --update');
    process.exit(1);
  }
  const baseline = existsSync(BASELINE_PATH) ? JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) : null;
  const grown = CATEGORIES.flatMap((c) =>
    Object.entries(current[c])
      .filter(([f, n]) => baseline && n > (baseline[c]?.[f] ?? 0))
      .map(([f, n]) => ({ category: c, file: f, n, was: baseline[c]?.[f] ?? 0 })),
  );
  if (update) {
    // Только вниз: рост и новые файлы в бейслайн не попадают.
    const next = Object.fromEntries(
      CATEGORIES.map((c) => [
        c,
        Object.fromEntries(
          Object.keys(baseline ? (baseline[c] ?? {}) : current[c])
            .sort((a, b) => a.localeCompare(b))
            .map((f) => [f, Math.min(baseline?.[c]?.[f] ?? Infinity, current[c][f] ?? 0)])
            .filter(([, n]) => n > 0),
        ),
      ]),
    );
    writeFileSync(BASELINE_PATH, JSON.stringify(next, null, 2) + '\n');
    console.log(`Бейслайн записан: ${summary(next)}.`);
  }
  if (grown.length) {
    console.error('❌ Значения вне Книги стиля (docs/STYLE.md):\n');
    for (const g of grown) console.error(`  [${g.category}] ${g.file}: ${g.n} (допустимо ${g.was})\n${lines(found[g.category][g.file])}`);
    console.error('');
    for (const c of new Set(grown.map((g) => g.category))) console.error(`${c}: ${helpFor(book, c)}`);
    console.error('\nИсключение — только строкой в exceptions у shared/src/theme/style-book.json. Снизил долг — --update.');
    process.exit(1);
  }
  if (!update) console.log(`✓ Книга стиля, долг без роста: ${summary(current)}`);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
