// Разбор для check-style-book: объявления CSS и ключи стиля в TS/TSX с местом в файле.
import { stripComments } from './gate-strip-comments.mjs';
import { parseCssRules } from './css-rules-parse.mjs';
import { readValue } from './type-roles-rules.mjs';
import { isPlaqueRule } from './style-book-scope-rules.mjs';

/** Делит по символам `sep` верхнего уровня: кавычки и скобки целы. */
export function splitTop(value, sep) {
  const out = [];
  let depth = 0;
  let quote = null;
  let cur = '';
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (quote) {
      cur += c;
      if (c === '\\') cur += value[++i] ?? '';
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    if (depth === 0 && !quote && sep.test(c)) {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}

// Анимация — тоже объявления: разборщик выкидывает @keyframes, поэтому имя at-правила прячется.
const cssText = (src) => stripComments(src, true).replace(/@(-\w+-)?keyframes/g, '@frames');

export const cssDecls = (src) =>
  parseCssRules(cssText(src))
    .filter((r) => !isPlaqueRule(r.selector))
    .flatMap((r) =>
      Object.entries(r.decls).map(([prop, value]) => ({
        prop,
        value,
        line: r.line,
        text: `${r.selector} { ${prop}: ${value} }`,
      })),
    );

export function lineCounter(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return (index) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

export const cssMedia = (src) => {
  const css = cssText(src);
  const lineOf = lineCounter(css);
  return [...css.matchAll(/@media\b[^{;]*/g)].map((m) => ({ line: lineOf(m.index), text: m[0].trim() }));
};

const KEY = /(?<![\w.$-])(['"]?)([a-zA-Z]\w*)\1\s*:(?!:)/g;
const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Ключи объектов (`padding: …`): { prop в kebab-case, value — выражение, start, end }. */
export function tsDecls(src) {
  return [...src.matchAll(KEY)].map((m) => {
    const from = m.index + m[0].length;
    const value = readValue(src, from);
    const start = from + src.slice(from).indexOf(value);
    return { prop: kebab(m[2]), value, index: m.index, start, end: start + value.length };
  });
}

const LITERAL = /^(?:(-?\d+(?:\.\d+)?)|'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)$/s;

/** Литералы выражения, включая ветки `?:`, `??`, `||`; переменные — слепая зона. */
export function literalsOf(expr) {
  const bare = expr.replace(/\s+as\s+\w+$/, '');
  const parts = LITERAL.test(bare) ? [bare] : splitTop(bare, /[?:|]/);
  return parts.flatMap((part) => {
    const m = part.replace(/^\(|\)$/g, '').match(LITERAL);
    if (!m) return [];
    if (m[1] !== undefined) return [{ num: Number(m[1]) }];
    return [{ str: (m[2] ?? m[3] ?? m[4]).replace(/\$\{[^}]*\}/g, 'var(--x)') }];
  });
}

/** Границы строковых литералов: [[start, end]]. */
export function stringSpans(src) {
  const re = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g;
  return [...src.matchAll(re)].map((m) => [m.index, m.index + m[0].length]);
}
