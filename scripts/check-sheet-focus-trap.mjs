#!/usr/bin/env node
// Гейт «полноэкранный лист держит фокус» (.claude/rules/frontend-visual.md, онбординг и доступность).
//
// Лист — файл с вызовом useHistorySheet (тот же поиск, что у check-history-sheet.mjs и
// check-screen-registry.mjs: history-sheet-scan.mjs). Без ловушки фокуса Tab уходит в фон
// под листом, а закрытие не возвращает фокус на открыватель. Ловушка в файле — useDialogA11y(,
// <FocusTrap, <BottomSheetShell, <HistorySheet, <Dialog, <ConfirmDialog (все — через useDialogA11y).
// Долг — scripts/sheet-focus-trap-baseline.json { "<файл>": причина }, только убывает: запись
// про файл с ловушкой или переставший быть листом — красное. Тест — src/test-support/gates/sheet-focus-trap.spec.ts.
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { scanOverlays } from './history-sheet-scan.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const BASELINE = 'scripts/sheet-focus-trap-baseline.json';
const TRAP = /\buseDialogA11y\(|<(?:FocusTrap|BottomSheetShell|HistorySheet|Dialog|ConfirmDialog)\b/;

/** Код без комментариев: упоминание в комментарии ловушкой не считается. */
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

export function hasTrap(src) {
  return TRAP.test(stripComments(src));
}

function readBaseline() {
  try {
    return JSON.parse(readFileSync(join(ROOT, BASELINE), 'utf8'));
  } catch {
    return null;
  }
}

function main() {
  const baseline = readBaseline();
  if (!baseline) {
    console.error(`Нет бейслайна ${BASELINE} (пустой — {}).`);
    process.exit(1);
  }
  const { hooked } = scanOverlays(ROOT);
  const problems = [];
  let trapped = 0;
  for (const file of [...hooked].sort()) {
    const ok = hasTrap(readFileSync(join(ROOT, file), 'utf8'));
    if (ok) trapped += 1;
    if (ok && file in baseline) problems.push(`протухшая запись: ${file} — ловушка уже есть, убери запись`);
    if (!ok && !(file in baseline)) problems.push(`${file}: лист с useHistorySheet без ловушки фокуса`);
  }
  for (const [file, reason] of Object.entries(baseline)) {
    if (!hooked.has(file)) problems.push(`протухшая запись: ${file} — файл больше не лист (или его нет)`);
    else if (String(reason).trim().length < 20) problems.push(`${file}: причина короче 20 символов`);
  }
  if (problems.length) {
    console.error('❌ Гейт ловушки фокуса в листах:\n');
    for (const p of problems) console.error(p);
    console.error(
      '\nЛист на весь экран без ловушки: Tab уходит в фон, закрытие теряет фокус. Оберни корень\n' +
        'каждой ветки рендера в <FocusTrap label="…"> (webapp/src/components/FocusTrap.tsx) или\n' +
        `возьми useDialogA11y. Законное исключение — "<файл>": "причина" в ${BASELINE}.`,
    );
    process.exit(1);
  }
  console.log(`✓ гейт ловушки фокуса: ${hooked.size} листов, ${trapped} с ловушкой, ${hooked.size - trapped} в бейслайне.`);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
