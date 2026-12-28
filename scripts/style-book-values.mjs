// Значения для Книги стиля: style-book.json держит только имена, значения живут в CSS.
import { readFileSync } from 'fs';
import { join } from 'path';
import { stripComments } from './gate-strip-comments.mjs';
import { parseCssRules, splitSelectorList } from './css-rules-parse.mjs';

export const TYPE_CSS = 'shared/src/theme/type.css';
export const SIGN_CSS = 'webapp/src/styles/paper.css';
const TOKEN_CSS = [
  'shared/src/theme/tokens.css',
  TYPE_CSS,
  'webapp/src/index.css',
  'webapp/src/styles/cabinet.css',
];
const DARK = /^(html)?\[data-theme=['"]dark['"]\]$/;
const PHONE = /max-width:\s*767px/;

/** { light, dark, phone, roles } — объявления токенов; roles — имена из type.css. */
export function readTokens(root) {
  const out = { light: new Map(), dark: new Map(), phone: new Map(), roles: new Set() };
  for (const file of TOKEN_CSS) {
    const css = readFileSync(join(root, file), 'utf8');
    for (const rule of parseCssRules(stripComments(css, true))) {
      const selectors = splitSelectorList(rule.selector);
      const base = rule.ctx.length === 0 && selectors.includes(':root');
      const dark = rule.ctx.length === 0 && selectors.some((s) => DARK.test(s));
      const phone = rule.ctx.some((c) => PHONE.test(c)) && selectors.includes(':root');
      for (const [name, value] of Object.entries(rule.decls)) {
        if (!name.startsWith('--')) continue;
        if (file === TYPE_CSS) out.roles.add(name);
        // Колонка оболочки (--tk-*) объявлена на .main, не на :root.
        if (base || (name.startsWith('--tk-') && rule.ctx.length === 0 && selectors.includes('.main')))
          out.light.set(name, value);
        if (dark) out.dark.set(name, value);
        if (phone) out.phone.set(name, value);
      }
    }
  }
  return out;
}

/** Значение токена с раскрытыми var(); theme — 'light' | 'dark'. */
export function resolve(tokens, name, theme = 'light', depth = 0) {
  const value = (theme === 'dark' && tokens.dark.get(name)) || tokens.light.get(name);
  if (value === undefined || depth > 8) return value;
  return value.replace(/var\((--[\w-]+)\)/g, (all, ref) => resolve(tokens, ref, theme, depth + 1) ?? all);
}

/** Все имена токенов, названные в Книге (поля token, tokens и каркас). */
export function namedTokens(node, key = '') {
  if (typeof node === 'string') {
    return ['token', 'tokens', 'side', 'tabbar'].includes(key) ? [node] : [];
  }
  if (Array.isArray(node)) return node.flatMap((n) => namedTokens(n, key));
  if (node && typeof node === 'object') {
    return Object.entries(node).flatMap(([k, v]) => namedTokens(v, k));
  }
  return [];
}

/** Расхождения Книги и CSS: необъявленный токен и роль type.css без строки в Книге. */
export function tokenProblems(book, tokens) {
  const missing = namedTokens(book)
    .filter((t) => !tokens.light.has(t))
    .map((t) => `токен ${t} назван в Книге, но в CSS не объявлен`);
  const listed = new Set(book.textRoles.map((r) => r.token));
  const unlisted = [...tokens.roles]
    .filter((t) => t.startsWith('--type-') && !listed.has(t))
    .map((t) => `роль ${t} объявлена в ${TYPE_CSS}, но в Книге её нет`);
  return [...missing, ...unlisted];
}
