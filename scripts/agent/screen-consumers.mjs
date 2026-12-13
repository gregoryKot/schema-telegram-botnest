#!/usr/bin/env node
// «Какие экраны реестра заденет правка»: PR, меняющий webapp/src/styles/** или общий компонент,
// кладёт в описание вывод этого скрипта. Граф — относительные импорты ts/tsx/css (webapp/src, shared/src),
// экран — запись webapp/src/screens/screenRegistry.ts, до которой от изменённого файла идёт цепочка импортов.
// Без аргументов — файлы, изменённые против origin/main; иначе пути аргументами.
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { spawnSync } from 'child_process';
import { dirname, join, resolve } from 'path';

const ROOT = resolve(import.meta.dirname, '..', '..');
const REGISTRY = 'webapp/src/screens/screenRegistry.ts';
const DIRS = ['webapp/src', 'shared/src'];
const EXT = ['', '.ts', '.tsx', '.css', '/index.ts', '/index.tsx'];
const IMPORT = /(?:from|import|@import)\s*\(?\s*['"](\.[^'"]+)['"]/g;

export const parseScreens = (src) =>
  [...src.matchAll(/\{[^{}]*\bid:\s*'([^']+)'[^{}]*\bfile:\s*'([^']+)'[^{}]*\}/g)].map((m) => ({ id: m[1], file: m[2] }));

function walk(root, dir, acc = []) {
  let names = [];
  try { names = readdirSync(join(root, dir)); } catch { return acc; }
  for (const n of names) {
    if (n === 'node_modules' || n === 'dist' || n.startsWith('.')) continue;
    const rel = `${dir}/${n}`;
    if (statSync(join(root, rel)).isDirectory()) walk(root, rel, acc);
    else if (/\.(tsx?|css)$/.test(n) && !/\.(test|spec)\.|\.test-helpers\./.test(n)) acc.push(rel);
  }
  return acc;
}

/** Map<файл, Set<файлы, которые его импортируют>> */
export function reverseGraph(root) {
  const rev = new Map();
  for (const rel of DIRS.flatMap((d) => walk(root, d))) {
    for (const m of readFileSync(join(root, rel), 'utf8').matchAll(IMPORT)) {
      const base = join(dirname(rel), m[1]).split('\\').join('/');
      const hit = EXT.map((e) => base + e).find((p) => /\.\w+$/.test(p) && existsSync(join(root, p)) && statSync(join(root, p)).isFile());
      if (!hit) continue;
      if (!rev.has(hit)) rev.set(hit, new Set());
      rev.get(hit).add(rel);
    }
  }
  return rev;
}

/** id экранов, чей файл достижим из любого изменённого файла по цепочке импортов. */
export function affectedScreens(root, changed) {
  const screens = parseScreens(readFileSync(join(root, REGISTRY), 'utf8'));
  const rev = reverseGraph(root);
  const seen = new Set(changed);
  const queue = [...changed];
  while (queue.length) for (const p of rev.get(queue.pop()) ?? []) if (!seen.has(p)) { seen.add(p); queue.push(p); }
  return screens.filter((s) => seen.has(s.file)).map((s) => s.id);
}

function main() {
  let changed = process.argv.slice(2);
  if (!changed.length) {
    const r = spawnSync('git', ['diff', '--name-only', 'origin/main...HEAD'], { cwd: ROOT, encoding: 'utf8' });
    changed = r.stdout.split('\n').filter(Boolean);
  }
  const ids = affectedScreens(ROOT, changed);
  console.log(ids.length ? `Экраны-потребители (${ids.length}): ${ids.join(', ')}` : 'Экранов реестра правка не задевает.');
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) main();
