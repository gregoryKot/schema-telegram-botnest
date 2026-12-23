#!/usr/bin/env node
// Гейт мёртвых экспортов (правило №11 CLAUDE.md): в src/, webapp/src и
// shared/src не появляется новых экспортов без не-тестового потребителя.
// check-dead-files.mjs видит только целые файлы; мёртвая функция в живом файле
// проходила мимо.
//
// Мёртвый экспорт: не импортируется прод-кодом и не используется в своём файле.
//   unused    — нет ни одной ссылки;
//   test-only — берут только тесты.
// Использованное внутри файла не считается (лишнее слово `export` — не долг).
//
// Слепые зоны: цепочка «мёртвый зовёт помощника в том же файле» (помощник
// жив); имя, совпавшее с локальной переменной (жив); путь модуля не литералом
// и `import.meta.glob` (не видны; glob сейчас только в тестах); непонятная
// форма import()/require()/`import * as` оживляет модуль целиком.
// Вынужденные зеркала (копия для другого пакета, напр.
// src/telegram/crisis-mirror) тоже входят в долг: причин в бейслайне нет.
//
//   node scripts/check-dead-exports.mjs            # проверка
//   node scripts/check-dead-exports.mjs --update   # зафиксировать список
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { findDeadExports } from './dead-exports-graph.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const BASELINE = join(ROOT, 'scripts', 'dead-exports-baseline.json');

const dead = findDeadExports(ROOT);
const current = Object.fromEntries([...dead].sort(([a], [b]) => (a < b ? -1 : 1)));
const count = (map, kind) => Object.values(map).filter((v) => v === kind).length;
const summary = `без потребителей ${count(current, 'unused')}, только в тестах ${count(current, 'test-only')}`;

if (process.argv.includes('--update')) {
  writeFileSync(BASELINE, `${JSON.stringify(current, null, 2)}\n`);
  console.log(`Бейслайн обновлён: ${summary}.`);
  process.exit(0);
}

if (!existsSync(BASELINE)) {
  console.error('❌ нет бейслайна — node scripts/check-dead-exports.mjs --update');
  process.exit(1);
}

const base = JSON.parse(readFileSync(BASELINE, 'utf8'));
const fresh = Object.keys(current).filter((k) => !(k in base));
const stale = Object.keys(base).filter((k) => !(k in current));
// Смена вида число долга не растит: сообщаем, но не падаем.
for (const k of Object.keys(base).filter((k) => k in current && base[k] !== current[k]))
  console.log(`ℹ ${k}: ${base[k]} → ${current[k]} (--update зафиксирует)`);

if (fresh.length + stale.length > 0) {
  if (fresh.length > 0) {
    console.error('❌ новые экспорты без не-тестового потребителя:');
    for (const k of fresh) console.error(`   ${k} (${current[k]})`);
    console.error(
      'Подключи, удали или убери `export`. Осознанное исключение — `--update`\n' +
        'и строка в описании PR: что выросло и почему (правило №15).',
    );
  }
  if (stale.length > 0) {
    console.error('❌ записи бейслайна протухли (удалён или подключён):');
    for (const k of stale) console.error(`   ${k}`);
    console.error('Зафиксируй прогресс: node scripts/check-dead-exports.mjs --update');
  }
  process.exit(1);
}

console.log(`✓ мёртвые экспорты не растут: ${summary}.`);
