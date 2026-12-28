// Правила check-type-roles: что считается шрифтом мимо роли и что вне гейта.
import { stripComments } from './gate-strip-comments.mjs';
import { parseCssRules } from './css-rules-parse.mjs';

// Вне гейта. Canvas и PDF рисуют из .ts, где CSS-переменных нет, — .ts не сканируется вовсе.
// @font-face и объявления чужих токенов не считаются; `--type-*` объявляет только type.css.
export const EXCLUDED = [
  /^shared\/src\/theme\/type\.css$/, // сами роли
  /(^|\/)plaque[\w-]*\.css$/, // визитка kotlarewski.gr: свои шрифты и свой стиль
];
export const isExcluded = (file) => EXCLUDED.some((re) => re.test(file));

const RESET = /^(inherit|unset|revert)$/;
// Шесть ролей и исключения Книги стиля (shared/src/theme/style-book.json); где исключение уместно, гейт не проверяет.
const ROLES = ['page', 'section', 'row', 'text', 'caption', 'action'];
const BOOK_EXCEPTIONS = ['mini', 'action-lg', 'num', 'num-big', 'greeting'];
const ROLE = new RegExp(`^var\\(\\s*--type-(${[...ROLES, ...BOOK_EXCEPTIONS].join('|')})\\s*\\)$`);
/** Роль задаётся только шортхендом: в font-size и font-family она невалидна. */
const isAllowed = (prop, value) => RESET.test(value) || (prop === 'font' && ROLE.test(value));

/** Попадания .css: [{ line, what }] — line у начала правила. */
export function findCssFonts(css) {
  const hits = [];
  for (const r of parseCssRules(stripComments(css, true))) {
    for (const prop of ['font', 'font-size', 'font-family']) {
      const value = r.decls[prop];
      if (value !== undefined && !isAllowed(prop, value))
        hits.push({ line: r.line, what: `${r.selector} { ${prop}: ${value} }` });
    }
    // Роль объявляется только в type.css: своя или переопределённая — шрифт мимо ролей.
    for (const [prop, value] of Object.entries(r.decls)) {
      if (prop.startsWith('--type-')) hits.push({ line: r.line, what: `${r.selector} { ${prop}: ${value} }` });
    }
  }
  return hits;
}

// Ключ объекта стиля; `fontSize?: …` и атрибуты SVG `fontSize={…}` не ловятся.
const KEY = /(?<![\w.$-])(['"]?)(fontSize|fontFamily|font)\1\s*:(?!:)/g;
const LITERAL = String.raw`('[^']*'|"[^"]*"|\`[^\`]*\`)`;
const VALUE = new RegExp(`^(?:[^?]*\\?\\s*)?${LITERAL}(?:\\s*:\\s*${LITERAL})?$`);

// Объявление роли из tsx: ключ объекта стиля или аргумент setProperty.
const DECL = /(['"`])(--type-[\w-]+)\1\s*\]?\s*[:,]/g;

/** Значение свойства с позиции `from`: до `,`, `;`, `}` или конца строки вне скобок и кавычек. */
function readValue(src, from) {
  let depth = 0;
  let quote = null;
  let i = from;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '(' || c === '{' || c === '[') depth++;
    else if (depth > 0 && (c === ')' || c === '}' || c === ']')) depth--;
    else if (depth === 0 && (c === ',' || c === ';' || c === '}' || (c === '\n' && src.slice(from, i).trim()))) break;
  }
  return src.slice(from, i).trim();
}

/** Попадания .tsx: [{ line, what }]. */
export function findInlineFonts(tsx) {
  const src = stripComments(tsx, false);
  const hits = [];
  const lineOf = (index) => src.slice(0, index).split('\n').length;
  for (const m of src.matchAll(DECL)) hits.push({ line: lineOf(m.index), what: `объявление ${m[2]}` });
  for (const m of src.matchAll(KEY)) {
    const prop = m[2] === 'font' ? 'font' : 'other';
    const value = readValue(src, m.index + m[0].length);
    if (/^(number|string)\b/.test(value)) continue; // тип пропа, а не стиль
    const literals = value.match(VALUE)?.slice(1).filter(Boolean);
    if (literals?.every((l) => isAllowed(prop, l.slice(1, -1)))) continue;
    hits.push({ line: lineOf(m.index), what: `${m[2]}: ${value}` });
  }
  return hits;
}
