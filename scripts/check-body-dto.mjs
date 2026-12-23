#!/usr/bin/env node
// Гейт: новый эндпоинт = DTO с class-validator (правило №6 CLAUDE.md).
//
// Что происходит без гейта. `ValidationPipe({ whitelist: true })` работает
// через `class-transformer`/`class-validator` — оба смотрят на РЕФЛЕКСИЮ
// класса (декораторы полей). У `interface`/`type`/`Record<...>` в рантайме
// этой информации нет вообще (TypeScript стирает её при компиляции), поэтому
// Nest молча пропускает тело запроса как есть, БЕЗ единой проверки. `@Body()
// dto: SomeInterface` выглядит типобезопасно на экране редактора и не
// проверяется никак в проде — компиляторная иллюзия.
//
// Найдено аудитом: 8 таких мест, включая ДВА публичных денежных эндпоинта —
// `POST /api/donation` и `POST /api/subscription` — принимающих произвольное
// тело без единой рантайм-проверки суммы/типа/полей.
//
// DTO — только класс, который ValidationPipe действительно проверит
// (body-dto-classes.mjs). Тело мимо DTO (@Body('field'), @RawBody(), req.body)
// — тоже нарушение (body-dto-rules.mjs). Законные случаи (вебхук с подписью) —
// в бейслайне с причиной.
//
//   node scripts/check-body-dto.mjs            # проверка
//   node scripts/check-body-dto.mjs --update    # зафиксировать бейслайн
//   node scripts/check-body-dto.mjs --verbose   # что именно найдено, file:line
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'fs';
import { dirname, join, relative } from 'path';
import { fileURLToPath } from 'url';
import { classRegistry } from './body-dto-classes.mjs';
import { bodyUses } from './body-dto-rules.mjs';
import { stripComments } from './gate-strip-comments.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const BASELINE = join(ROOT, 'scripts', 'body-dto-baseline.json');
const UPDATE = process.argv.includes('--update');
const VERBOSE = process.argv.includes('--verbose');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry.startsWith('.') || entry === 'node_modules' || entry === 'dist') continue;
    if (statSync(full).isDirectory()) walk(full, out);
    else if (full.endsWith('.ts') && !/\.(spec|test|e2e-spec)\.ts$/.test(full)) out.push(full);
  }
  return out;
}

const files = new Map(
  walk(SRC).map((f) => [
    relative(ROOT, f).split('\\').join('/'),
    stripComments(readFileSync(f, 'utf8'), false),
  ]),
);
const registry = classRegistry(files);

const violations = []; // { key, file, what, line }
let totalUnkeyed = 0;
let totalOk = 0;

// Любой файл, а не только *.controller.ts: переименование не выводит из-под гейта.
for (const [rel, text] of files) {
  const imports = registry.imports.get(rel);
  const validated = (type) => registry.isValidated(type, rel);
  for (const use of bodyUses(text, imports, validated)) {
    totalUnkeyed++;
    if (use.ok) {
      totalOk++;
      continue;
    }
    const line = text.slice(0, use.index).split('\n').length;
    violations.push({ key: `${rel}:${use.label}`, file: rel, what: use.what, line });
  }
}

// ── Сверка с бейслайном ─────────────────────────────────────────────────────
const foundKeys = [...new Set(violations.map((v) => v.key))].sort();

if (UPDATE) {
  const base = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
  const next = {};
  for (const key of foundKeys) next[key] = base[key] ?? 'ПРИЧИНА НЕ УКАЗАНА — впиши';
  writeFileSync(BASELINE, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`Бейслайн обновлён: ${foundKeys.length} нарушений.`);
  for (const key of foundKeys) console.log(`   ${key}`);
  process.exit(0);
}

if (!existsSync(BASELINE)) {
  console.error(
    `❌ нет бейслайна ${BASELINE} — зафиксируй текущее состояние:\n` +
      '   node scripts/check-body-dto.mjs --update',
  );
  process.exit(1);
}

const base = JSON.parse(readFileSync(BASELINE, 'utf8'));
const known = new Set(Object.keys(base));
const fresh = foundKeys.filter((k) => !known.has(k));
const goneButListed = [...known].filter((k) => !foundKeys.includes(k));
const noReason = Object.entries(base).filter(([, why]) => String(why).length < 20);

if (VERBOSE) {
  for (const v of violations) {
    console.log(`   ${v.file}:${v.line} — ${v.what}`);
  }
}

const problems = [];
if (fresh.length > 0) {
  problems.push(
    'тело запроса без class-DTO (ValidationPipe для него прозрачен, в рантайме' +
      ' не проверяется):',
    ...fresh
      .map((k) => violations.find((v) => v.key === k))
      .map((v) => `   ${v.file}:${v.line} — ${v.what}`),
  );
}
if (goneButListed.length > 0) {
  problems.push(
    'записи бейслайна протухли — нарушения больше нет (появился DTO или' +
      ' код удалён):',
    ...goneButListed.map((k) => `   ${k}`),
  );
}
if (noReason.length > 0) {
  problems.push(
    'исключение без внятной причины (следующий редактор не поймёт риск):',
    ...noReason.map(([k]) => `   ${k}`),
  );
}

if (problems.length > 0) {
  console.error('❌ гейт DTO у @Body():');
  for (const p of problems) console.error(p);
  console.error(
    'DTO — `export class FooDto` с декоратором class-validator на КАЖДОМ поле\n' +
      '(база и вложенные — тоже; @ValidateNested — с @Type), импорт не `type`.\n' +
      'interface/type/Record, @Body(\'поле\'), req.body не проверяются в рантайме.\n' +
      'Если обход осознан (например,\n' +
      'подписанный внешний payload, whitelist сломал бы верификацию), впиши\n' +
      'причину:\n' +
      '   node scripts/check-body-dto.mjs --update',
  );
  process.exit(1);
}

console.log(
  `✓ гейт DTO у @Body(): ${totalUnkeyed} параметров, ${totalOk} — class-DTO,` +
    ` ${foundKeys.length} известных исключений.`,
);
