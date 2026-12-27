// Цвета потребностей для canvas — те же значения, что --need-* в webapp/src/index.css.
export const NEED_INK_VARS = {
  '--need-1': '#dc512e',
  '--need-2': '#a86f00',
  '--need-3': '#2a6fdb',
  '--need-4': '#b43db4',
  '--need-5': '#0f8a6d',
  '--need-1-strong': '#b83a1a',
  '--need-2-strong': '#855700',
  '--need-3-strong': '#1d57b5',
  '--need-4-strong': '#8f2a8f',
  '--need-5-strong': '#0a6b54',
} as const;

/** Цвет данных потребности (NEED_DATA_PAPER, решение 7) — столбик, полоска. */
export const NEED_DATA_VARS = [
  '--need-1',
  '--need-2',
  '--need-3',
  '--need-4',
  '--need-5',
] as const;

/** Число текстом — читаемый токен того же оттенка (history/needInk.ts). */
export const NEED_TEXT_VARS = [
  '--need-1-strong',
  '--need-2-strong',
  '--need-3-strong',
  '--need-4-strong',
  '--need-5-strong',
] as const;
