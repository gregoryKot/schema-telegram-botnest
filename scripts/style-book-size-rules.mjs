// Размерные категории check-style-book: radius, shadow, spacing, width. Наборы берутся из Книги.
import { splitTop } from './style-book-parse-rules.mjs';

const RESET = /^(inherit|unset|initial|revert)$/;
const SIDES = 'top|right|bottom|left|inline|block';
const RADIUS_PROP = /^(-webkit-)?border(-[a-z]+)*-radius$/;
const SHADOW_PROP = /^(-webkit-)?box-shadow$/;
const SPACE_PROP = new RegExp(`^(padding|margin)(-(${SIDES})(-(start|end))?)?$|^(grid-|row-|column-)?gap$`);
const words = (value) => splitTop(value, /[\s/]/);

export function sizeRules(book) {
  const radii = book.radii.map((r) => r.token);
  const shadows = book.shadows.map((s) => s.token);
  const spaces = book.spacing.tokens;
  const widths = book.widths.map((w) => w.token);
  const steps = new Set([0, ...spaces.map((t) => Number(t.match(/\d+$/)[0]))]);
  const named = (tokens, word) => tokens.some((t) => new RegExp(`^var\\(\\s*${t}\\s*\\)$`).test(word));
  const foreign = (tokens, prefix, word) => {
    const used = word.match(new RegExp(`var\\(\\s*(${prefix}[\\w-]+)`));
    return used !== null && !tokens.includes(used[1]);
  };

  // Число или px/rem мимо шкалы; %, em, vw, calc() и чужие var() — слепая зона.
  const badSpace = (word) => {
    if (word.startsWith('var(')) return foreign(spaces, '--space-', word);
    const m = word.match(/^(-?)(\d*\.?\d+)(px|rem)?$/);
    if (!m || m[1]) return false;
    return !steps.has(Number(m[2]) * (m[3] === 'rem' ? 16 : 1));
  };
  const badRadius = (word) => {
    if (word === '50%' || RESET.test(word)) return false;
    if (word.startsWith('var(')) return foreign(radii, '--r-', word);
    return /^-?\d*\.?\d+(px|rem|%)?$/.test(word) && parseFloat(word) !== 0;
  };
  const okShadow = (part) => {
    if (part === 'none' || RESET.test(part) || named(shadows, part)) return true;
    const rest = words(part).filter((w) => w !== 'inset');
    const color = rest.find((w) => named(['--accent', '--accent-line', '--accent-red', '--bg'], w));
    const lengths = rest.filter((w) => w !== color);
    // Кольцо: без смещения и размытия, только spread.
    return Boolean(color) && lengths.length >= 2 && lengths.length <= 4 &&
      lengths.slice(0, 3).every((w) => /^0(px|rem)?$/.test(w));
  };
  const okWidth = (value) =>
    /^(none|100%|0|0px|max-content|min-content|fit-content)$/.test(value) || RESET.test(value) ||
    widths.some((t) => new RegExp(`var\\(\\s*${t}\\b`).test(value)) || /^calc\(\s*100%\s*-/.test(value) ||
    value.includes('var(');

  /** Категория нарушения для строкового значения свойства или null. */
  return (prop, value) => {
    if (RADIUS_PROP.test(prop)) return words(value).some(badRadius) ? 'radius' : null;
    if (SHADOW_PROP.test(prop)) return splitTop(value, /,/).every(okShadow) ? null : 'shadow';
    if (SPACE_PROP.test(prop)) return words(value).some(badSpace) ? 'spacing' : null;
    if (prop === 'max-width') return okWidth(value) ? null : 'width';
    return null;
  };
}

/** Переломы @media по ширине и высоте — только из Книги. */
export function badMedia(book, text) {
  const legal = new Set(
    book.breakpoints.flatMap((b) => {
      const dim = /высот/.test(b.name) ? 'height' : 'width';
      const [below, above] = b.edge.split('/');
      return [`max-${dim}:${below}`, `min-${dim}:${above}`];
    }),
  );
  const found = [...text.matchAll(/\b((?:max|min)-(?:width|height))\s*:\s*([\d.]+)([a-z]*)/g)];
  const range = /\(\s*[\d.a-z]*\s*[<>]=?\s*(width|height)|\(\s*(width|height)\s*[<>]/.test(text);
  return range || found.some(([, side, num, unit]) => unit !== 'px' || !legal.has(`${side}:${Math.floor(num)}`));
}
