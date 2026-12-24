#!/usr/bin/env node
// Направление зависимостей в src/ (правило №11): два каталога верхнего уровня не
// импортируют друг друга. Накопленные встречные пары лежат в
// scripts/src-directions-baseline.json и только убывают. Файлы в корне src/
// (app.module, main, middleware) — сборка приложения, в пары не входят.
// `--list` — пары с файлами, `--update` — убрать разорванные (новых не пишет).
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'fs';
import { dirname, join, relative, resolve, sep } from 'path';

const ROOT = resolve(import.meta.dirname, '..');
const SRC = join(ROOT, 'src');
const BASELINE = join(ROOT, 'scripts', 'src-directions-baseline.json');
const IMPORT =
  /(?:\bfrom|\bimport\(|\brequire\(|^\s*import)\s*['"](\.{1,2}\/[^'"]*|\.{1,2})['"]/gm;

function* walk(dir) {
  for (const name of readdirSync(dir).filter((n) => !n.startsWith('.'))) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'test-support') yield* walk(p);
    } else if (/\.ts$/.test(name) && !/\.(spec|test|d)\.ts$/.test(name))
      yield p;
  }
}

/** Каталог верхнего уровня внутри src/ или null (корень src/ и всё вне src/). */
function zoneOf(path) {
  const parts = relative(SRC, path).split(sep);
  if (parts[0] === '..') return null;
  if (parts.length > 1) return parts[0];
  return existsSync(path) && statSync(path).isDirectory()
    ? parts[0] || null
    : null;
}

const edges = new Map();
for (const file of walk(SRC)) {
  const from = zoneOf(file);
  if (!from) continue;
  for (const m of readFileSync(file, 'utf8').matchAll(IMPORT)) {
    const to = zoneOf(resolve(dirname(file), m[1]));
    if (!to || to === from) continue;
    const key = `${from} -> ${to}`;
    if (!edges.has(key)) edges.set(key, new Set());
    edges.get(key).add(relative(ROOT, file).split(sep).join('/'));
  }
}

const pairs = [...edges.keys()]
  .map((k) => k.split(' -> '))
  .filter(([a, b]) => a < b && edges.has(`${b} -> ${a}`))
  .map(([a, b]) => `${a} <-> ${b}`)
  .sort();
const baseline = existsSync(BASELINE)
  ? JSON.parse(readFileSync(BASELINE, 'utf8'))
  : {};
const added = pairs.filter((p) => !(p in baseline));
const stale = Object.keys(baseline).filter((p) => !pairs.includes(p));

const files = (pair) => {
  const [a, b] = pair.split(' <-> ');
  return [`${a} -> ${b}`, `${b} -> ${a}`]
    .map((k) => `   ${k}: ${[...edges.get(k)].sort().join(', ')}`)
    .join('\n');
};

if (process.argv.includes('--list')) {
  for (const p of pairs) console.log(`${p}\n${files(p)}`);
}
if (process.argv.includes('--update')) {
  for (const p of stale) delete baseline[p];
  writeFileSync(BASELINE, JSON.stringify(baseline, null, 2) + '\n');
  stale.length = 0;
}

for (const p of added)
  console.error(`❌ новая встречная зависимость: ${p}\n${files(p)}`);
for (const p of stale)
  console.error(`❌ пара разорвана, убери из бейслайна: ${p}`);
if (added.length) {
  console.error(
    'Два каталога src/ не импортируют друг друга: общее вынеси в третий, который\n' +
      'сам этих двух не знает. Бейслайн руками не пополняют без причины в PR.',
  );
}
if (stale.length)
  console.error('node scripts/check-src-directions.mjs --update');
if (added.length || stale.length) process.exit(1);
console.log(
  `✓ новых встречных зависимостей нет (пар в долге: ${pairs.length})`,
);
