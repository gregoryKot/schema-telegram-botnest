#!/usr/bin/env node
// Шкала радиусов сайта (стиль «3 · Яркий», docs/design/REDESIGN_2026-10.md):
//   • карточки и блоки — не круглее 28px (литерал ≤28 или var(--r-N));
//   • капсула var(--r-pill) — только у кнопок-действий и чипов (правила — check-radius-scale-rules.mjs);
//     литерал 999/9999/100px не пишется вовсе.
// Смотрит border-radius в .css и borderRadius / radius={N} в .ts/.tsx (webapp/src, shared/src).
// Абсолютный, без бейслайна: замены сделаны целиком, замораживать нечему.
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { stripComments } from './gate-strip-comments.mjs';
import {
  EXEMPT,
  PILL_SELECTOR,
  PILL_ALLOW,
  INLINE_PILL_ALLOW,
  MAX_PX,
} from './check-radius-scale-rules.mjs';

const ROOT = join(import.meta.dirname, '..');
const SCAN_DIRS = ['webapp/src', 'shared/src'];

function walk(dir, acc = []) {
  let entries;
  try {
    entries = readdirSync(join(ROOT, dir)).filter((n) => !n.startsWith('.'));
  } catch {
    return acc;
  }
  for (const name of entries) {
    const rel = `${dir}/${name}`;
    if (statSync(join(ROOT, rel)).isDirectory()) {
      if (name !== 'node_modules' && name !== 'dist') walk(rel, acc);
      continue;
    }
    if (/\.(spec|test)\.(ts|tsx)$/.test(name) || name.endsWith('.d.ts')) continue;
    if (/\.(ts|tsx|css)$/.test(name)) acc.push(rel);
  }
  return acc;
}

const bigPx = (v) => (v.match(/(\d+(?:\.\d+)?)px/g) ?? []).some((p) => parseFloat(p) > MAX_PX);

/** Причина нарушения для значения радиуса или null. */
function judge(value, { pillOk }) {
  const v = value.trim();
  if (bigPx(v)) return `литерал круглее ${MAX_PX}px — var(--r-28) и ниже, у кнопки и чипа var(--r-pill)`;
  if (/var\(--r-pill\)/.test(v) && !pillOk) return 'капсула var(--r-pill) — только у кнопок и чипов';
  return null;
}

function lineAt(text, idx) {
  let n = 1;
  for (let i = 0; i < idx; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

function scanCss(text) {
  const hits = [];
  const css = stripComments(text, true);
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    // Каждый селектор списка — кнопка или чип: соседство с карточкой в одном правиле капсулу ей не даёт.
    const pillOk = sel.split(',').every((s) => PILL_SELECTOR.test(s) || PILL_ALLOW.has(s.trim()));
    const bodyAt = m.index + m[1].length + 1;
    for (const d of m[2].matchAll(/(border(?:-[a-z]+)*-radius)\s*:\s*([^;]+)/g)) {
      const why = judge(d[2], { pillOk });
      if (why) hits.push({ ln: lineAt(css, bodyAt + d.index), hit: `${sel} { ${d[0].trim()} }`, why });
    }
  }
  return hits;
}

function scanTs(text, file) {
  const hits = [];
  const pillOk = INLINE_PILL_ALLOW.has(file);
  stripComments(text, false)
    .split('\n')
    .forEach((line, i) => {
      for (const m of line.matchAll(/\b(border\w*Radius)\s*:\s*(\d+(?:\.\d+)?|'[^']*'|"[^"]*")/g)) {
        const raw = m[2].replace(/^['"]|['"]$/g, '');
        const v = /^\d+(\.\d+)?$/.test(raw) ? `${raw}px` : raw;
        const why = judge(v, { pillOk });
        if (why) hits.push({ ln: i + 1, hit: m[0], why });
      }
      for (const m of line.matchAll(/\bradius=(?:\{(\d+(?:\.\d+)?)\}|['"](\d+(?:\.\d+)?)(?:px)?['"])/g)) {
        if (parseFloat(m[1] ?? m[2]) > MAX_PX) hits.push({ ln: i + 1, hit: m[0], why: `скелетон круглее ${MAX_PX}px — форма контента ≤${MAX_PX}` });
      }
    });
  return hits;
}

function main() {
  const found = [];
  const skipped = new Map();
  for (const file of SCAN_DIRS.flatMap((d) => walk(d))) {
    const ex = EXEMPT.find(([, re]) => re.test(file));
    if (ex) {
      skipped.set(ex[0], (skipped.get(ex[0]) ?? 0) + 1);
      continue;
    }
    let src;
    try {
      src = readFileSync(join(ROOT, file), 'utf8');
    } catch {
      continue;
    }
    const hits = file.endsWith('.css') ? scanCss(src) : scanTs(src, file);
    for (const h of hits) found.push({ file, ...h });
  }

  if (found.length) {
    console.error(`❌ Радиус мимо шкалы: ${found.length}.\n`);
    for (const h of found) console.error(`  ${h.file}:${h.ln} «${h.hit}»\n    ${h.why}`);
    console.error(
      '\nШкала: блоки и карточки ≤28 (var(--r-28) и ниже), капсула var(--r-pill) — только у кнопок ' +
        'и чипов; круг — 50%.\n' +
        'Новая кнопка или чип с другим именем — строка в PILL_ALLOW (scripts/check-radius-scale-rules.mjs) с причиной.',
    );
    process.exit(1);
  }
  const ex = [...skipped].map(([why, n]) => `${n} файл. — ${why}`).join('; ');
  console.log(`✓ радиусы по шкале${ex ? ` (вне шкалы: ${ex})` : ''}`);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
