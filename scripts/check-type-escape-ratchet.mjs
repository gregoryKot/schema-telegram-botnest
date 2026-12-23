#!/usr/bin/env node
// Храповик обходов типов и линтера в не-тестовом коде: `as unknown as`, non-null `!`
// и `eslint-disable` без пояснения. Каждое молча выключает проверку; число не растёт.
// Пояснение — `-- причина` в самой директиве или строка-комментарий прямо над ней.
//   node scripts/check-type-escape-ratchet.mjs [--update] [--list]
import { spawnSync } from 'child_process';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { createRequire } from 'module';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const BASELINE_PATH = join(ROOT, 'scripts', 'type-escape-baseline.json');
const TREES = ['src', 'webapp/src', 'shared/src', 'game/src'];
const TEST_FILE = /(\.(spec|test|e2e-spec)\.|\.(spec|test)-helpers?\.|(^|\/)test-support\/)/;
const LABELS = {
  asUnknownAs: '`as unknown as`',
  nonNull: 'non-null `!`',
  bareDisable: '`eslint-disable` без пояснения',
};

function loadTs() {
  for (const pkg of ['package.json', 'webapp/package.json']) {
    try {
      return createRequire(join(ROOT, pkg))('typescript');
    } catch {
      // следующий пакет
    }
  }
  console.error('❌ check-type-escape-ratchet: не найден typescript (npm ci)');
  process.exit(1);
}
const ts = loadTs();

function listFiles() {
  const res = spawnSync('git', ['ls-files', '-co', '--exclude-standard', ...TREES], {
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
    .filter((p) => /\.tsx?$/.test(p) && !TEST_FILE.test(p) && existsSync(join(ROOT, p)));
}

const DIRECTIVE = /^(?:\/\/|\/\*)\s*eslint-disable(?:-next-line|-line)?\b/;

/** Только настоящие комментарии: «//» внутри строки или текста JSX сюда не попадает. */
function comments(source, text) {
  const found = new Map();
  const visit = (node) => {
    // SyntaxList начинается там же, где его первый ребёнок, в том числе JsxText.
    if (node.kind !== ts.SyntaxKind.JsxText && node.kind !== ts.SyntaxKind.SyntaxList) {
      for (const get of [ts.getLeadingCommentRanges, ts.getTrailingCommentRanges])
        for (const r of get(text, node.pos) ?? []) found.set(r.pos, r);
    }
    node.getChildren(source).forEach(visit);
  };
  visit(source);
  const lineOf = (pos) => source.getLineAndCharacterOfPosition(pos).line;
  return [...found.values()].map((r) => ({
    text: text.slice(r.pos, r.end),
    start: lineOf(r.pos),
    end: lineOf(r.end),
    // Комментарий на своей строке (в JSX — после `{`), а не хвост строки с кодом.
    own: /^\s*\{?\s*$/.test(text.slice(text.lastIndexOf('\n', r.pos) + 1, r.pos)),
  }));
}

function bareDisables(source, text) {
  const all = comments(source, text);
  const above = new Map(all.filter((c) => c.own).map((c) => [c.end, c]));
  return all
    .filter((c) => DIRECTIVE.test(c.text) && !/\s--\s+\S/.test(c.text))
    .filter((c) => {
      for (let p = above.get(c.start - 1); p; p = above.get(p.start - 1)) {
        if (/eslint-(?:disable|enable)/.test(p.text)) return true;
        if (/\p{L}/u.test(p.text)) return false;
      }
      return true;
    })
    .map((c) => c.start + 1);
}

function scan(file) {
  const text = readFileSync(join(ROOT, file), 'utf8');
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const hits = { asUnknownAs: [], nonNull: [], bareDisable: bareDisables(source, text) };
  const line = (node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
  const visit = (node) => {
    if (ts.isNonNullExpression(node)) hits.nonNull.push(line(node));
    if (ts.isAsExpression(node)) {
      let inner = node.expression;
      while (ts.isParenthesizedExpression(inner)) inner = inner.expression;
      if (ts.isAsExpression(inner) && inner.type.kind === ts.SyntaxKind.UnknownKeyword)
        hits.asUnknownAs.push(line(node));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return hits;
}

const all = Object.fromEntries(Object.keys(LABELS).map((k) => [k, []]));
for (const file of listFiles()) {
  const hits = scan(file);
  for (const key of Object.keys(LABELS))
    for (const n of hits[key]) all[key].push(`${file}:${n}`);
}
const totals = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.length]));

if (process.argv.includes('--list')) console.log(JSON.stringify(all, null, 2));
if (process.argv.includes('--update')) {
  writeFileSync(BASELINE_PATH, JSON.stringify(totals, null, 2) + '\n');
  console.log(`Бейслайн обновлён: ${JSON.stringify(totals)}`);
  process.exit(0);
}

let baseline;
try {
  baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
} catch {
  console.error('Нет бейслайна — node scripts/check-type-escape-ratchet.mjs --update');
  process.exit(1);
}

const grown = Object.keys(LABELS).filter((k) => totals[k] > (baseline[k] ?? 0));
if (grown.length > 0) {
  for (const k of grown)
    console.error(`❌ обходы типов: ${LABELS[k]} — ${baseline[k] ?? 0} → ${totals[k]}.`);
  console.error(
    'Сузь тип проверкой вместо каста и `!`; отключению линтера допиши `-- причина`.\n' +
      'Где именно: node scripts/check-type-escape-ratchet.mjs --list',
  );
  process.exit(1);
}

const better = Object.keys(LABELS).some((k) => totals[k] < baseline[k]);
console.log(
  `✓ обходы типов: ${JSON.stringify(totals)}` +
    (better ? ' — стало лучше, зафиксируй: --update' : ' (без роста)'),
);
