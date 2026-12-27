// Чернила и бумага share-карточки — значениями, а не var(): canvas не читает CSS-переменные,
// а карточка всегда светлая «бумажная» и не зависит от темы приложения (её отправляют в чужой
// мессенджер, где тёмной темы сайта нет). Значения — светлая тема `webapp/src/index.css`
// (блок `:root, html[data-theme="light"], .light-lock`); сверка — ink.test.ts (правило №4).
// Имена бумаги знаков (PAPER_INK) — те же, что PAPER в `webapp/src/components/art/paper.ts`
// (сверка — `webapp/src/share/signsCanvas.test.ts`).
import { softHex } from './color';
import { NEED_DATA_VARS, NEED_INK_VARS, NEED_TEXT_VARS } from './needInkVars';

/** CSS-переменная светлой темы → значение. Ключ — имя переменной целиком. */
export const INK_VARS: Readonly<Record<string, string>> = {
  '--bg': '#ffffff',
  '--surface': '#ffffff',
  '--text': '#17161c',
  '--text-sub': '#3f3c4b',
  '--text-muted': '#5e5b6b',
  '--accent': '#5b3df5',
  ...NEED_INK_VARS,
  '--c-rose': '#c46b6b',
  '--c-amber': '#c2862a',
  '--c-ochre': '#a17f1f',
  '--c-moss': '#6b8156',
  '--c-teal': '#4f8285',
  '--c-slate': '#5d6d8a',
  '--c-plum': '#8a5a85',
  '--c-clay': '#b06f4a',
  '--c-rose-strong': '#bd1f55',
  '--c-moss-strong': '#5a6e48',
  '--c-amber-strong': '#8c601e',
  '--c-clay-strong': '#8f5b3c',
  '--accent-blue': '#5d6d8a',
  '--accent-green': '#5a6e48',
  '--accent-yellow': '#8c601e',
  '--accent-red': '#bd1f55',
  '--accent-orange': '#8f5b3c',
  '--accent-pink': '#8a5a85',
};

/** Чернила карточки: текст, подписи, тихие линии. */
export const INK = {
  page: INK_VARS['--bg'],
  surface: INK_VARS['--surface'],
  text: INK_VARS['--text'],
  sub: INK_VARS['--text-sub'],
  muted: INK_VARS['--text-muted'],
  accent: INK_VARS['--accent'],
  /** rgb чернил для полупрозрачных линий и пазов. */
  rgb: '23, 22, 28',
} as const;

/** Бумага знаков (PAPER в art/paper.ts): имя → CSS-переменная, которой знак красится на сайте. */
export const PAPER_VARS = {
  moss: '--c-moss',
  brown: '--text-sub',
  clay: '--c-clay',
  slate: '--c-slate',
  amber: '--c-amber',
  plum: '--c-plum',
  surface: '--surface',
} as const;

/** Бумага знаков значением — палитра значков кабинета (paper.css): акцент, коралл, мягкий акцент. */
export const PAPER_INK = {
  moss: INK.accent,
  sage: '#8b73f7',
  brown: INK_VARS['--text-sub'],
  clay: '#ff7a59',
  slate: INK.muted,
  amber: '#8b73f7',
  plum: '#8b73f7',
  hollow: `rgba(${INK.rgb}, 0.1)`,
  surface: INK_VARS['--surface'],
} as const;
export type PaperName = keyof typeof PAPER_INK;

/** Порядок потребностей карточек — NEED_COLOR_ORDER (needs/needColors.ts). */
export const NEED_INK_ORDER = [
  'attachment',
  'autonomy',
  'expression',
  'play',
  'limits',
] as const;
export { NEED_DATA_VARS, NEED_TEXT_VARS };

const needIndex = (id: string) =>
  (NEED_INK_ORDER as readonly string[]).indexOf(id);

/** Цвет данных потребности значением; неизвестная — null (без выдуманного цвета). */
export function needDataInk(id: string): string | null {
  const i = needIndex(id);
  return i < 0 ? null : INK_VARS[NEED_DATA_VARS[i]];
}

/** Цвет числа потребности; неизвестная — подпись текста. */
export function needTextInk(id: string): string {
  const i = needIndex(id);
  return i < 0 ? INK.sub : INK_VARS[NEED_TEXT_VARS[i]];
}

/** 'var(--x)' → значение светлой темы; hex и rgb — как есть; незнакомая переменная — подпись. */
export function inkOf(value: string): string {
  const m = /^var\((--[\w-]+)\)$/.exec(value.trim());
  if (!m) return value;
  return INK_VARS[m[1]] ?? INK.sub;
}

/** Вторая форма знака потребности: color-mix(in oklch, цвет 45%, white) значением. */
const NEED_SOFT: readonly string[] = NEED_INK_ORDER.map((_, i) => softHex(INK_VARS[NEED_DATA_VARS[i]]));

export function needSoftInk(id: string): string | null {
  return NEED_SOFT[needIndex(id)] ?? null;
}

/** Полоски трекера и знаки потребностей — цветами потребностей; у остальных знаков своей раскраски нет. */
export function needSignFills(sign: string): (string | null)[] | undefined {
  if (sign === 'strokes') return NEED_INK_ORDER.map(needDataInk);
  const id = sign.startsWith('need_') ? sign.slice(5) : '';
  const main = needDataInk(id);
  const soft = needSoftInk(id);
  if (!main) return undefined;
  // У автономии первой фигурой идёт земля, а не полоска.
  return id === 'autonomy' ? [soft, main] : [main, soft];
}

/** Чернила с прозрачностью: линии, пазы, пустые места. */
export const inkAlpha = (alpha: number) => `rgba(${INK.rgb}, ${alpha})`;
