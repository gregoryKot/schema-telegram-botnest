#!/usr/bin/env node
// Гейт «каждый полноэкранный лист стоит в реестре экранов» (.claude/rules/frontend.md).
//
// Дизайн-проход шёл по карте маршрутов, а листы, диалоги и шаги потоков, открываемые кнопкой,
// в карту не входили и глазами не смотрелись. Реестр — webapp/src/screens/screenRegistry.ts:
// запись { id, file, kind, route, open } на каждый лист. Лист — тот же поиск, что у
// check-history-sheet.mjs (history-sheet-scan.mjs), плюс любой вызов useHistorySheet.
// Лист без записи — красный; долг — scripts/screen-registry-baseline.json { "<файл>": причина },
// только убывает: запись про файл, вставший в реестр или переставший быть листом, — красное.
// Тест — src/test-support/gates/screen-registry.spec.ts.
import { existsSync, readFileSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { scanOverlays } from './history-sheet-scan.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const REGISTRY = 'webapp/src/screens/screenRegistry.ts';
const BASELINE = 'scripts/screen-registry-baseline.json';
const FIELDS = ['id', 'file', 'kind', 'route', 'open'];
const KINDS = new Set(['sheet', 'dialog', 'frame', 'step', 'menu']);

/** Записи реестра: объектные литералы с полем file (строковые значения в одинарных кавычках). */
export function parseRegistry(src) {
  return [...src.matchAll(/\{[^{}]*\bfile:\s*'[^{}]*\}/g)].map((m) => {
    const rec = { line: src.slice(0, m.index).split('\n').length };
    for (const f of FIELDS) {
      const v = new RegExp(`\\b${f}:\\s*'((?:[^'\\\\]|\\\\.)*)'`).exec(m[0]);
      rec[f] = v ? v[1].trim() : '';
    }
    return rec;
  });
}

function readJson(rel) {
  try {
    return JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
  } catch {
    return null;
  }
}

function main() {
  if (!existsSync(join(ROOT, REGISTRY))) {
    console.error(`Нет реестра экранов ${REGISTRY}.`);
    process.exit(1);
  }
  const records = parseRegistry(readFileSync(join(ROOT, REGISTRY), 'utf8'));
  const baseline = readJson(BASELINE);
  if (!baseline) {
    console.error(`Нет бейслайна ${BASELINE} (пустой — {}).`);
    process.exit(1);
  }
  const { overlays, hooked } = scanOverlays(ROOT);
  const screens = new Set([...overlays.keys(), ...hooked]);
  const problems = [];
  const ids = new Set();
  const registered = new Set();
  for (const r of records) {
    const at = `${REGISTRY}:${r.line}`;
    const empty = FIELDS.filter((f) => !r[f]);
    if (empty.length) problems.push(`${at}: пустые поля ${empty.join(', ')}`);
    if (r.kind && !KINDS.has(r.kind)) problems.push(`${at}: kind «${r.kind}» — не из ${[...KINDS].join('|')}`);
    if (r.id && ids.has(r.id)) problems.push(`${at}: id «${r.id}» повторяется`);
    ids.add(r.id);
    if (r.file && !existsSync(join(ROOT, r.file))) problems.push(`${at}: файла ${r.file} нет`);
    registered.add(r.file);
  }
  const missing = [...screens].filter((f) => !registered.has(f) && !(f in baseline)).sort();
  if (missing.length) problems.push('листы без записи в реестре экранов:', ...missing.map((f) => `   ${f}`));
  for (const [file, reason] of Object.entries(baseline)) {
    if (registered.has(file)) problems.push(`протухшая запись бейслайна: ${file} уже в реестре — убери из ${BASELINE}`);
    else if (!screens.has(file)) problems.push(`протухшая запись бейслайна: ${file} больше не лист (или файла нет)`);
    else if (String(reason ?? '').trim().length < 10) problems.push(`${BASELINE}: ${file} — причина короче 10 символов`);
  }
  if (problems.length) {
    console.error('❌ Реестр экранов (.claude/rules/frontend.md, «Реестр экранов»):\n');
    for (const p of problems) console.error(p);
    console.error(
      `\nЛист вне реестра не попадает в дизайн-проход и съёмку экранов. Добавь в ${REGISTRY}\n` +
        "  { id: 'kebab-id', file: '<путь>', kind: 'sheet|dialog|frame|step|menu', route: '/путь', open: 'Раздел → «Кнопка»' }.",
    );
    process.exit(1);
  }
  const debt = Object.keys(baseline).length;
  console.log(`✓ реестр экранов: ${screens.size} листов, ${records.length} записей, ${debt} в бейслайне.`);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
