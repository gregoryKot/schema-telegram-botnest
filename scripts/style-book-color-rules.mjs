// Цветовые категории check-style-book: литералы, вычеркнутые имена и --c-*, оттенок числом, ds-класс без CSS.
import { ALLOW_BRAND_COLORS } from './check-color-drift.mjs';
import { splitTop } from './style-book-parse-rules.mjs';

const HEX = /(?<![&\w]|url\(['"]?)#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![\w-])/gi;
const FUNC = /(?<![\w-])(rgba?|hsla?|oklch|oklab)\(/g;
const NUMERIC = /^[-+]?\d*\.?\d+(%|deg|turn|rad)?$/;

const BRANDS = new Set(ALLOW_BRAND_COLORS.map((h) => h.toLowerCase()));
const fullHex = (hex) => {
  const d = hex.slice(1).toLowerCase();
  return `#${d.length < 6 ? [...d.slice(0, 3)].map((c) => c + c).join('') : d.slice(0, 6)}`;
};

function closing(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return i;
  }
  return text.length;
}

/** Числовые каналы после замены вложенных var()/calc() на метку; `from var(…)` — не литерал. */
function channels(inner) {
  if (/^\s*from\s+var\(/.test(inner)) return [];
  let flat = inner.replace(/\$\{[^}]*\}/g, 'V');
  for (let m; (m = /[a-z-]*\(/i.exec(flat)); ) {
    flat = `${flat.slice(0, m.index)}V${flat.slice(closing(flat, m.index) + 1)}`;
  }
  const list = flat.split(',').map((s) => s.trim());
  if (list.length === 1) return flat.split('/')[0].trim().split(/\s+/);
  return list.length === 2 && list[0] === 'V' ? [] : list.slice(0, 3);
}

/** Цветовые литералы текста: [{ index, what }]; бренды площадок не считаются. */
export function colorLiterals(text) {
  const hex = [...text.matchAll(HEX)]
    .filter((m) => !BRANDS.has(fullHex(m[0])))
    .map((m) => ({ index: m.index, what: m[0] }));
  const funcs = [...text.matchAll(FUNC)].flatMap((m) => {
    const end = closing(text, m.index + m[1].length);
    const nums = channels(text.slice(m.index + m[0].length, end));
    if (!nums.some((n) => NUMERIC.test(n))) return [];
    const asHex = `#${nums.map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
    if (m[1].startsWith('rgb') && BRANDS.has(asHex)) return [];
    return [{ index: m.index, what: text.slice(m.index, end + 1).replace(/\s+/g, ' ') }];
  });
  return [...hex, ...funcs];
}

/** Вычеркнутые имена Книги и --c-* вне «Справочника»: [{ index, what, background }]. */
export function retiredUses(book, text, inGuide) {
  const list = book.retiredColors.flatMap((r) =>
    (r.names ?? []).map((name) => ({ name, to: r.to, background: r.only === 'background' })),
  );
  if (!inGuide) list.push({ name: '--c-*', to: 'токены раздела «Цвета» (--c-* — только «Справочник»)' });
  return list.flatMap(({ name, to, background }) => {
    const tail = name.endsWith('*') ? '[\\w-]*' : '';
    const re = new RegExp(`var\\(\\s*${name.replace('*', '')}${tail}\\s*[,)]`, 'g');
    return [...text.matchAll(re)].map((m) => ({
      index: m.index,
      what: `${m[0].replace(/[\s,)]+$/, '')}) → ${to}`,
      background,
    }));
  });
}

const HUE_USES = [
  /var\(\s*--h\s*,\s*[\d.]+/g, // запасное число в var()
  /(?<![\w-])hue=(\{\s*|["'])\d+/g, // проп числом
  /(?<!function\s+)\bhueStyle\(/g, // оттенок не из «Справочника»
];
const H_KEY = /(['"`])--h\1(?:\s+as\s+[\w.]+)?\s*\]?\s*:/g;
const isNumber = (literal) => literal.num !== undefined || /^\s*-?[\d.]+(deg)?\s*$/.test(literal.str);

/** Оттенок числом в TS: индексы попаданий; `read` отдаёт литералы выражения с позиции. */
export function tsHueUses(src, decls, read) {
  const uses = HUE_USES.flatMap((re) => [...src.matchAll(re)].map((m) => ({ index: m.index, what: m[0] })));
  for (const m of src.matchAll(H_KEY)) {
    if (read(m.index + m[0].length).some(isNumber)) uses.push({ index: m.index, what: "'--h' числом" });
  }
  for (const d of decls.filter((x) => x.prop === 'hue')) {
    if (read(d.start).some(isNumber)) uses.push({ index: d.index, what: `hue: ${d.value}` });
  }
  return uses;
}

export const cssHue = (prop, value) =>
  (prop === '--h' && NUMERIC.test(value)) || /var\(\s*--h\s*,\s*[\d.]+/.test(value);

export const definedClasses = (cssTexts) =>
  new Set(cssTexts.flatMap((css) => [...css.matchAll(/\.(ds-[\w-]+)/g)].map((m) => m[1])));

/** `ds-…` внутри строки без единого правила в CSS; `ds-x--${…}` — слепая зона. */
export function dsUses(src, spans, defined) {
  return [...src.matchAll(/(?<![\w.#/-])ds-[\w-]+(\$\{)?/g)]
    .filter((m) => !m[1] && !m[0].endsWith('-') && !defined.has(m[0]))
    .filter((m) => spans.some(([a, b]) => m.index > a && m.index < b))
    .map((m) => ({ index: m.index, what: `.${m[0]} — такого класса в CSS нет` }));
}

/** Значения свойства без строк и url(): слово white в `content` цветом не является. */
export const colorWords = (value) =>
  splitTop(value.replace(/url\([^)]*\)|'[^']*'|"[^"]*"/g, ''), /[\s,()/]/).filter((w) => /^(white|black)$/.test(w));
