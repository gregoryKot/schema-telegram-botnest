// Попадания check-style-book по одному файлу: [{ category, line, what, text }], одно объявление — одно.
import { stripComments } from './gate-strip-comments.mjs';
import { readValue } from './gate-read-value.mjs';
import { PALETTE_FILES } from './check-color-drift.mjs';
import { cssDecls, cssMedia, literalsOf, lineCounter, stringSpans, tsDecls } from './style-book-parse-rules.mjs';
import { badMedia, sizeRules } from './style-book-size-rules.mjs';
import { colorLiterals, colorWords, cssHue, dsUses, retiredUses, tsHueUses } from './style-book-color-rules.mjs';

const MASK = /^(-webkit-)?mask/;
const SHADOW = /^(-webkit-)?box-shadow$/;
const FILL = /^background(-color)?$/;
const COLOR_KEY = /^(color|background(-color|-image)?|border(-\w+)*|outline(-color)?|fill|stroke|(stop|flood|caret|accent)-color|text-shadow|filter|-webkit-text-fill-color)$/;
// Помощник CSS-маски (`fadeMask`, с маленькой буквы) со строками до конца объявления: `#000` там — прозрачность.
// `CriticMask` и другие компоненты — рисунки, их цвет считается.
const MASK_HELPER = /^(?:export\s+)?(?:function|const)\s+[a-z]\w*Mask\b.*(?:\n(?![^\s})\]]).*)*/gm;

export function cssHits(book, src, file, inGuide) {
  const size = sizeRules(book);
  const hits = [];
  for (const d of cssDecls(src)) {
    const hit = (category, what = d.text) => hits.push({ category, line: d.line, what, text: d.text });
    const category = size(d.prop, d.value);
    if (category) hit(category);
    if (!inGuide && cssHue(d.prop, d.value)) hit('hue');
    if (MASK.test(d.prop) || SHADOW.test(d.prop)) continue;
    if (d.prop.startsWith('--') && PALETTE_FILES.includes(file)) continue;
    const found = [
      ...colorLiterals(d.value).map((c) => c.what),
      ...colorWords(d.value),
      ...retiredUses(book, d.value, inGuide)
        .filter((u) => !u.background || FILL.test(d.prop))
        .map((u) => u.what),
    ];
    if (found.length) hit('color', `${d.text} — ${found.join(', ')}`);
  }
  for (const m of cssMedia(src)) {
    if (badMedia(book, m.text)) hits.push({ category: 'width', line: m.line, what: m.text, text: m.text });
  }
  return hits;
}

/** Значение ключа стиля: литералы; число — px, цвет и переменные остаются слепой зоной. */
function sizeOfDecl(size, d) {
  for (const l of literalsOf(d.value)) {
    const value = l.num === undefined ? l.str.trim() : l.num === 0 ? '0' : `${l.num}px`;
    const category = value && size(d.prop, value);
    if (category) return category;
  }
  return null;
}

export function tsHits(book, source, inGuide, defined) {
  const src = stripComments(source, false);
  const size = sizeRules(book);
  const decls = tsDecls(src);
  const spans = stringSpans(src);
  const lineOf = lineCounter(src);
  const lines = src.split('\n');
  const hits = [];
  const hit = (category, index, what) =>
    hits.push({ category, line: lineOf(index), what, text: lines[lineOf(index) - 1].trim() });

  for (const d of decls) {
    const category = sizeOfDecl(size, d);
    if (category) hit(category, d.index, `${d.prop}: ${d.value}`);
  }
  for (const m of src.matchAll(/(?<![\w-])radius=(?:\{\s*([\d.]+)\s*\}|(["'])([^"']*)\2)/g)) {
    const value = m[1] === undefined ? m[3] : Number(m[1]) === 0 ? '0' : `${m[1]}px`;
    if (size('border-radius', value)) hit('radius', m.index, m[0]);
  }
  if (!inGuide) {
    const read = (from) => literalsOf(readValue(src, from));
    for (const u of tsHueUses(src, decls, read)) hit('hue', u.index, u.what);
  }

  // Цвет: объявление — ключ со значением, иначе строка, в которой стоит литерал.
  const inside = (index) => (d) => index >= d.start && index < d.end;
  const skipped = decls.filter((d) => MASK.test(d.prop) || SHADOW.test(d.prop));
  const leaves = decls.filter((d) => !/^[{[]/.test(d.value));
  const words = [
    ...leaves
      .filter((d) => COLOR_KEY.test(d.prop))
      .flatMap((d) => literalsOf(d.value).flatMap((l) => colorWords(l.str ?? '').map((what) => ({ index: d.start, what })))),
    ...[...src.matchAll(/\b(fill|stroke|stopColor|floodColor|color)=\{?\s*["'](white|black)["']/g)]
      .map((m) => ({ index: m.index, what: `${m[1]}=${m[2]}` })),
  ];
  const units = new Map();
  const masks = [...src.matchAll(MASK_HELPER)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  for (const c of [...colorLiterals(src), ...retiredUses(book, src, inGuide), ...words]) {
    if ([...skipped, ...masks].some(inside(c.index))) continue;
    const decl = leaves.filter(inside(c.index)).at(-1);
    if (c.background && !FILL.test(decl?.prop ?? '')) continue;
    const unit = decl?.start ?? spans.find(([a, b]) => c.index >= a && c.index < b)?.[0] ?? c.index;
    units.set(unit, [...(units.get(unit) ?? []), c]);
  }
  for (const found of units.values()) hit('color', found[0].index, found.map((c) => c.what).join(', '));

  for (const u of dsUses(src, spans, defined)) hit('ds', u.index, u.what);
  return hits;
}
