#!/usr/bin/env node
// Храповик размера файлов (правило №10 CLAUDE.md: «Лимит размера файла —
// честный и всеобщий»). До июля 2026 правило «~150 строк, потолок 300»
// держалось на честном слове — ни одного механизма принуждения, и 80 файлов
// пробили потолок (худший — 3370 строк). Правило без гейта не работает.
//
// Механизм — пофайловый храповик (как eslint/jscpd baseline):
//   1. Каждый файл из бейслайна может только УМЕНЬШАТЬСЯ (или стоять). Рост
//      сверх зафиксированного размера роняет CI — раздутый файл дробится,
//      а не пухнет дальше.
//   2. Любой НОВЫЙ файл (не в бейслайне) держится на жёстком потолке
//      NEW_FILE_LIMIT=300. Новый код обязан жить по правилу с первого дня.
//
// Исторический долг заморожен в бейслайне и обязан таять: снизил размер —
// зафиксируй прогресс, чтобы файл нельзя было снова раздуть:
//   node scripts/check-file-size-ratchet.mjs --update
// Тексты справочника и плоские реестры без логики — под своим потолком
// (file-size-data-files.mjs), в бейслайн не пишутся.
import { spawnSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { DATA_FILE_LIMIT, splitDataFiles } from './file-size-data-files.mjs';
const ROOT = join(import.meta.dirname, '..');
const BASELINE_PATH = join(ROOT, 'scripts', 'file-size-baseline.json');
const UPDATE = process.argv.includes('--update');

// Новый файл (не в бейслайне) не имеет права родиться больше этого — жёсткий
// потолок из CLAUDE.md. Легитимное исключение (крупный дата-файл) заводится
// осознанно через --update и видно в диффе PR.
const NEW_FILE_LIMIT = 300;

const CODE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
// Что не считаем кодом проекта: vendor, сборки, декларации, тесты (растут
// законно вместе с покрытием). Экспорт — ради теста гейта.
export const EXCLUDE = [
  /(^|\/)node_modules\//,
  /(^|\/)dist\//,
  /(^|\/)coverage\//,
  /(^|\/)build\//,
  /\.d\.ts$/,
  // Тест-файл распознаётся и через точку (foo.spec.ts), и через дефис
  // (auth-flows.e2e-spec.ts). Раньше вторая форма под исключение НЕ попадала,
  // и сквозные тесты жили под храповиком роста: чтобы дописать сценарий,
  // приходилось ужимать соседние — гейт выдавливал покрытие вместо того,
  // чтобы его защищать (найдено 2026-08-22, при добавлении e2e на ротацию
  // refresh-токена). Инфраструктура тестов (test/e2e-support/**, фикстуры)
  // под гейтом остаётся: это обычные модули, они обязаны дробиться.
  /[.-](spec|test)\.(ts|tsx|js|jsx)$/,
  /(^|\/)webapp\/public\//,
];
function listFiles() {
  const res = spawnSync('git', ['ls-files'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0) {
    console.error('❌ git ls-files не отработал:\n' + (res.stderr || ''));
    process.exit(1);
  }
  return res.stdout
    .split('\n')
    .filter(Boolean)
    .filter((p) => CODE_EXT.test(p))
    .filter((p) => !EXCLUDE.some((re) => re.test(p)));
}
function countLines(relPath) {
  try {
    const txt = readFileSync(join(ROOT, relPath), 'utf8');
    if (txt === '') return 0;
    // Финальный перевод строки не считаем отдельной строкой (как `wc -l`+1
    // договорённость — здесь берём число строк текста).
    const n = txt.split('\n').length;
    return txt.endsWith('\n') ? n - 1 : n;
  } catch {
    return null; // файл удалён между ls-files и чтением — пропускаем
  }
}

// CLI-логика — только при запуске как скрипт (не при импорте EXCLUDE).
/** Файлы, изменённые относительно origin/main; null — сравнить не с чем. */
function changedAgainstMain() {
  const res = spawnSync('git', ['diff', '--name-only', 'origin/main'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0) return null;
  return new Set(res.stdout.split('\n').filter(Boolean));
}

function main() {
const files = listFiles();
const allSizes = {};
for (const f of files) {
  const n = countLines(f);
  if (n !== null) allSizes[f] = n;
}
// Файлы данных — под своим потолком; бейслайн и --update их не знают.
const { code: sizes, data: dataSizes, why } = splitDataFiles(ROOT, allSizes);

if (UPDATE) {
  // Точечно: запись файла, не менявшегося против origin/main, остаётся как была —
  // иначе --update переписывает сотни строк и параллельные PR конфликтуют.
  // Нет origin/main или бейслайна — полная пересборка.
  const changed = changedAgainstMain();
  let prev = null;
  try {
    prev = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
  } catch {}
  const merged = {};
  for (const [f, n] of Object.entries(sizes)) {
    merged[f] = changed && prev && f in prev && !changed.has(f) ? prev[f] : n;
  }
  // Сортировка по ПУТИ, а не по размеру: при сортировке по размеру ужавшийся
  // файл переезжал через полфайла, и диффы параллельных агентов перекрывались
  // почти всегда. По пути строка стоит на месте (см. .gitattributes).
  const sorted = Object.fromEntries(
    Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(BASELINE_PATH, JSON.stringify(sorted, null, 2) + '\n');
  const over = Object.values(sizes).filter((n) => n > NEW_FILE_LIMIT).length;
  console.log(
    `Бейслайн обновлён (${changed && prev ? 'точечно, по изменённым файлам' : 'целиком'}): ` +
      `${Object.keys(sizes).length} файлов, ` +
      `${over} сверх потолка ${NEW_FILE_LIMIT} (зафиксированы как долг).`,
  );
  process.exit(0);
}
let baseline;
try {
  baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
} catch {
  console.error(
    'Нет бейслайна — сгенерируй: node scripts/check-file-size-ratchet.mjs --update',
  );
  process.exit(1);
}
const grown = []; // файл из бейслайна вырос
const newBig = []; // новый файл сразу больше потолка
const dataBig = Object.entries(dataSizes).filter(([, n]) => n > DATA_FILE_LIMIT);
for (const [f, n] of Object.entries(sizes)) {
  if (f in baseline) {
    if (n > baseline[f]) grown.push({ f, was: baseline[f], now: n });
  } else if (n > NEW_FILE_LIMIT) {
    newBig.push({ f, now: n });
  }
}

if (grown.length || newBig.length || dataBig.length) {
  if (grown.length) {
    console.error('❌ файл-храповик: файлы выросли сверх зафиксированного размера:');
    for (const { f, was, now } of grown.sort((a, b) => b.now - b.was - (a.now - a.was)))
      console.error(`   ${f}: ${was} → ${now} (+${now - was})${why(f)}`);
    console.error(
      'Правило №10 CLAUDE.md: раздутый файл дробится (выноси хуки/подкомпоненты/сервисы),\n' +
        'а не пухнет дальше. Если рост неизбежен и осознан — обнови бейслайн:\n' +
        '  node scripts/check-file-size-ratchet.mjs --update',
    );
  }
  if (newBig.length) {
    console.error(
      `❌ файл-храповик: новые файлы больше потолка ${NEW_FILE_LIMIT} строк:`,
    );
    for (const { f, now } of newBig.sort((a, b) => b.now - a.now))
      console.error(`   ${f}: ${now}${why(f)}`);
    console.error(
      `Новый код живёт по правилу с первого дня (~150 строк, потолок ${NEW_FILE_LIMIT}).\n` +
        'Крупный дата-файл — осознанное исключение через --update (видно в диффе PR).',
    );
  }
  if (dataBig.length) {
    console.error(`❌ файл-храповик: файлы данных больше потолка ${DATA_FILE_LIMIT} строк:`);
    for (const [f, n] of dataBig) console.error(`   ${f}: ${n}`);
    console.error('Запись справочника или реестр делится по смыслу (раздел, книга).');
  }
  process.exit(1);
}

// Прогресс: сколько файлов усохло против бейслайна.
const shrunk = Object.entries(sizes).filter(
  ([f, n]) => f in baseline && n < baseline[f],
).length;
const overCap = Object.values(sizes).filter((n) => n > NEW_FILE_LIMIT).length;
const data = Object.keys(dataSizes).length;
const dataNote = data ? `; ${data} файлов данных до ${DATA_FILE_LIMIT}` : '';
console.log(
  shrunk
    ? `✓ файл-храповик: без роста, ${shrunk} файлов усохло — зафиксируй: ` +
        `node scripts/check-file-size-ratchet.mjs --update (${overCap} ещё сверх ${NEW_FILE_LIMIT})`
    : `✓ файл-храповик: без роста (${overCap} файлов сверх потолка ${NEW_FILE_LIMIT} — долг тает по мере рефакторинга${dataNote})`,
);
}
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
