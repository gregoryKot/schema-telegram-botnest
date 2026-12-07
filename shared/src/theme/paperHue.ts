// Оттенки бумаги — словарь языка бумаги (entityLook.ts); имена и опоры — docs/design/APP_2026-11.md.
/** Бумага: допустимые оттенки (oklch(0.915 0.03 h) у .pp-paper). Основные — шаг ~45°; промежуточные (олива, мята, лагуна…) — для длинных вкладок, где каждому листу нужен свой оттенок. */
export const PAPER_HUE = {
  rose: 25,
  clay: 28,
  peach: 45,
  sand: 58,
  straw: 70,
  olive: 95,
  fern: 115,
  sage: 135,
  moss: 145,
  mint: 170,
  teal: 195,
  lagoon: 215,
  sky: 240,
  iris: 265,
  lilac: 290,
  plum: 310,
  mauve: 335,
  berry: 355,
} as const;
export type PaperHue = (typeof PAPER_HUE)[keyof typeof PAPER_HUE];
